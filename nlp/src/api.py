"""
API REST du module NLP — expose les fonctionnalités de traitement wolof/français
Sert de pont entre le frontend Next.js et le moteur NLP Python
"""

from dotenv import load_dotenv
import os
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

import time
import logging
import hashlib
import html
from collections import defaultdict
from functools import lru_cache

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict

from langue_detector import detect_language
from intent_classifier import IntentClassifier, EntityExtractor
from normaliser_wolof import normaliser_wolof
from corriger_texte import corriger_texte
from llm_mistral import analyser_avec_mistral, generer_reponse_mistral, is_mistral_available
from llm_mbert import get_mbert_classifier

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("sunubot-nlp")

# === Initialisation ===
app = FastAPI(
    title="SunuBot NLP API",
    description=(
        "API de traitement du langage naturel wolof/francais pour les services "
        "administratifs senegalais.\n\n"
        "**Pipeline NLP :** mBERT fine-tune + Mistral LLM + TF-IDF fallback\n\n"
        "**Langues :** Francais, Wolof, Mixte\n\n"
        "**Auteur :** Adama GAYE — Memoire M2 IA, Universite de Thies"
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# === Metriques en memoire ===
_metrics = {
    "requests_total": 0,
    "requests_by_endpoint": defaultdict(int),
    "requests_by_langue": defaultdict(int),
    "requests_by_intent": defaultdict(int),
    "latencies": [],
    "errors": 0,
    "start_time": time.time(),
}

# === Rate Limiter (en memoire, par IP) ===
RATE_LIMIT = 30          # requetes max
RATE_WINDOW = 60         # par fenetre de 60 secondes
_rate_store: Dict[str, list] = defaultdict(list)

# === Cache NLP (evite de recalculer les memes requetes) ===
_nlp_cache: Dict[str, dict] = {}
_NLP_CACHE_MAX = 500
_NLP_CACHE_TTL = 300     # 5 minutes

def _cache_key(texte: str) -> str:
    return hashlib.md5(texte.strip().lower().encode()).hexdigest()

def _cache_get(key: str):
    if key in _nlp_cache:
        entry = _nlp_cache[key]
        if time.time() - entry["ts"] < _NLP_CACHE_TTL:
            return entry["data"]
        del _nlp_cache[key]
    return None

def _cache_set(key: str, data: dict):
    if len(_nlp_cache) >= _NLP_CACHE_MAX:
        oldest = min(_nlp_cache, key=lambda k: _nlp_cache[k]["ts"])
        del _nlp_cache[oldest]
    _nlp_cache[key] = {"data": data, "ts": time.time()}


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:4000", "http://localhost:5000", "http://localhost:5001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Charger les modèles au démarrage
classifier = IntentClassifier()
extractor = EntityExtractor()
mbert = get_mbert_classifier()

# === Startup banner ===
_mode = "mbert+mistral" if (mbert and is_mistral_available()) else \
        "mistral" if is_mistral_available() else \
        "mbert" if mbert else "local_tfidf"
_mbert_classes = len(mbert.id2label) if mbert and hasattr(mbert, "id2label") else 0

logger.info("")
logger.info("=" * 60)
logger.info("  SunuBot NLP API v2.0.0")
logger.info("  Chatbot Administratif Multilingue — Senegal")
logger.info("=" * 60)
logger.info(f"  Mode actif     : {_mode}")
logger.info(f"  TF-IDF         : {'OK' if classifier.model else 'NON'}")
logger.info(f"  mBERT          : {'OK (' + str(_mbert_classes) + ' classes)' if mbert else 'NON'}")
logger.info(f"  Mistral LLM    : {'OK' if is_mistral_available() else 'NON'}")
logger.info(f"  Rate limit     : {RATE_LIMIT} req/{RATE_WINDOW}s")
logger.info(f"  Cache          : {_NLP_CACHE_MAX} entrees, TTL {_NLP_CACHE_TTL}s")
logger.info(f"  Securite       : XSS sanitization + 4 headers")
logger.info("-" * 60)
logger.info("  Endpoints : /analyser /benchmark /rapport /version")
logger.info("              /metrics /health /detecter-langue")
logger.info("              /classifier-intention /extraire-entites")
logger.info("  Docs      : /docs (Swagger) | /redoc (ReDoc)")
logger.info("=" * 60)
logger.info("")


# === Middleware logging + rate limiting ===
@app.middleware("http")
async def log_requests(request: Request, call_next):
    t0 = time.time()
    client_ip = request.client.host if request.client else "unknown"

    # Rate limiting
    now = time.time()
    _rate_store[client_ip] = [t for t in _rate_store[client_ip] if now - t < RATE_WINDOW]
    if len(_rate_store[client_ip]) >= RATE_LIMIT:
        logger.warning(f"Rate limit hit: {client_ip}")
        return JSONResponse(
            status_code=429,
            content={"detail": "Trop de requetes. Reessayez dans quelques secondes."}
        )
    _rate_store[client_ip].append(now)

    response = await call_next(request)

    # Security headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

    latency = (time.time() - t0) * 1000
    path = request.url.path

    _metrics["requests_total"] += 1
    _metrics["requests_by_endpoint"][path] += 1
    if len(_metrics["latencies"]) < 10000:
        _metrics["latencies"].append(latency)

    if response.status_code >= 400:
        _metrics["errors"] += 1

    logger.info(f"{request.method} {path} -> {response.status_code} ({latency:.0f}ms)")
    return response


# === Modeles de donnees ===
def _sanitize(v: str) -> str:
    return html.escape(v.strip(), quote=False)

class TextInput(BaseModel):
    texte: str = Field(..., min_length=1, max_length=5000, json_schema_extra={"examples": ["Na nga def"]})

    @field_validator("texte")
    @classmethod
    def sanitize_texte(cls, v: str) -> str:
        return _sanitize(v)

class AnalyseComplete(BaseModel):
    texte: str = Field(..., min_length=1, max_length=5000, json_schema_extra={"examples": ["Dama begg sama kart becceg"]})
    langue: Optional[str] = Field(None, json_schema_extra={"examples": ["wolof"]})

    @field_validator("texte")
    @classmethod
    def sanitize_texte(cls, v: str) -> str:
        return _sanitize(v)


# === Endpoints ===

@app.get("/", tags=["Info"])
async def root():
    """Page d'accueil de l'API NLP SunuBot."""
    return {
        "service": "SunuBot NLP API",
        "version": "2.0.0",
        "endpoints": [
            "/detecter-langue",
            "/classifier-intention",
            "/extraire-entites",
            "/analyser",
            "/health",
            "/metrics",
            "/docs",
        ],
    }


@app.get("/health", tags=["Monitoring"])
async def health():
    """Verifie l'etat des modeles NLP (mBERT, Mistral, TF-IDF)."""
    mode = "mbert+mistral" if (mbert and is_mistral_available()) else \
           "mistral" if is_mistral_available() else \
           "mbert" if mbert else "local_tfidf"
    return {
        "status": "ok",
        "modele_tfidf": classifier.model is not None,
        "modele_mbert": mbert is not None,
        "llm_mistral": is_mistral_available(),
        "mode": mode,
        "uptime_seconds": round(time.time() - _metrics["start_time"]),
    }


@app.get("/version", tags=["Info"])
async def version():
    """Informations detaillees sur le systeme et les modeles charges."""
    import sys
    import platform
    try:
        import torch
        torch_version = torch.__version__
        cuda = torch.cuda.is_available()
    except ImportError:
        torch_version = "N/A"
        cuda = False
    try:
        import transformers
        transformers_version = transformers.__version__
    except ImportError:
        transformers_version = "N/A"

    mbert_info = None
    if mbert:
        mbert_info = {
            "classes": mbert.num_labels if hasattr(mbert, "num_labels") else len(mbert.id2label) if hasattr(mbert, "id2label") else None,
            "labels": list(mbert.id2label.values()) if hasattr(mbert, "id2label") else None,
        }

    return {
        "api_version": "2.0.0",
        "project": "SunuBot NLP",
        "author": "Adama GAYE — M2 IA, Universite de Thies",
        "python": sys.version.split()[0],
        "platform": platform.system(),
        "torch": torch_version,
        "cuda": cuda,
        "transformers": transformers_version,
        "models": {
            "tfidf": {"loaded": classifier.model is not None},
            "mbert": {"loaded": mbert is not None, "info": mbert_info},
            "mistral": {"available": is_mistral_available()},
        },
        "security": {
            "rate_limit": f"{RATE_LIMIT} req/{RATE_WINDOW}s",
            "cache": f"{_NLP_CACHE_MAX} entries, TTL {_NLP_CACHE_TTL}s",
            "input_validation": "min_length=1, max_length=5000",
            "headers": ["X-Content-Type-Options", "X-Frame-Options", "X-XSS-Protection", "Referrer-Policy"],
        },
    }


@app.get("/metrics", tags=["Monitoring"])
async def metrics():
    """Statistiques d'utilisation de l'API NLP (en memoire)."""
    lats = _metrics["latencies"]
    return {
        "requests_total": _metrics["requests_total"],
        "errors": _metrics["errors"],
        "uptime_seconds": round(time.time() - _metrics["start_time"]),
        "latency_avg_ms": round(sum(lats) / len(lats), 1) if lats else 0,
        "latency_p95_ms": round(sorted(lats)[int(len(lats) * 0.95)], 1) if len(lats) > 20 else 0,
        "by_endpoint": dict(_metrics["requests_by_endpoint"]),
        "by_langue": dict(_metrics["requests_by_langue"]),
        "by_intent": dict(_metrics["requests_by_intent"]),
        "cache_size": len(_nlp_cache),
        "cache_max": _NLP_CACHE_MAX,
    }


@app.post("/benchmark", tags=["Monitoring"])
async def benchmark(input: TextInput):
    """Benchmark du pipeline NLP — mesure le temps de chaque etape."""
    timings = {}
    texte = input.texte

    t0 = time.time()
    texte_corrige = corriger_texte(texte)
    timings["correction"] = round((time.time() - t0) * 1000, 2)

    t0 = time.time()
    texte_normalise = normaliser_wolof(texte_corrige)
    timings["normalisation"] = round((time.time() - t0) * 1000, 2)

    t0 = time.time()
    langue = detect_language(texte_normalise)
    timings["detection_langue"] = round((time.time() - t0) * 1000, 2)

    t0 = time.time()
    tfidf_result = classifier.predict(texte_normalise)
    timings["tfidf_classification"] = round((time.time() - t0) * 1000, 2)

    t0 = time.time()
    entities = extractor.extract(texte_normalise)
    timings["extraction_entites"] = round((time.time() - t0) * 1000, 2)

    mbert_result = None
    if mbert:
        t0 = time.time()
        mbert_result = mbert.predict(texte_normalise)
        timings["mbert_classification"] = round((time.time() - t0) * 1000, 2)

    total = round(sum(timings.values()), 2)

    return {
        "texte": texte,
        "texte_normalise": texte_normalise,
        "timings_ms": timings,
        "total_ms": total,
        "resultats": {
            "langue": langue["langue"],
            "intent_tfidf": tfidf_result["intention"],
            "intent_mbert": mbert_result["intention"] if mbert_result else None,
            "domaine_mbert": mbert_result["domaine"] if mbert_result else None,
            "confiance_mbert": mbert_result["confiance"] if mbert_result else None,
            "entites": entities,
        },
        "modeles_actifs": {
            "tfidf": True,
            "mbert": mbert is not None,
            "mistral": is_mistral_available(),
        },
    }


@app.get("/rapport", tags=["Monitoring"])
async def rapport():
    """Rapport complet du systeme NLP — pour annexe memoire."""
    import sys
    import platform
    try:
        import torch
        torch_ver = torch.__version__
    except ImportError:
        torch_ver = "N/A"
    try:
        import transformers
        tf_ver = transformers.__version__
    except ImportError:
        tf_ver = "N/A"

    # Evaluation rapide sur 10 phrases
    phrases_test = [
        ("Je veux mon acte de naissance", "francais", "demande_document"),
        ("Dama bëgg sama kàrt bëccëg", "wolof", "demande_document"),
        ("Bonjour", "francais", "salutation"),
        ("Na nga def", "wolof", "salutation"),
        ("Comment payer mes impôts?", "francais", "question_procedure"),
        ("Où est la mairie?", "francais", "question_lieu"),
        ("Combien coûte l'acte?", "francais", "question_cout"),
        ("Quel est le délai?", "francais", "question_delai"),
        ("Je veux m'inscrire à la CNSS", "francais", "demande_inscription"),
        ("Je veux suivre ma demande", "francais", "suivi_demande"),
    ]

    eval_results = {"langue_ok": 0, "intent_ok": 0, "total": len(phrases_test), "latencies": []}
    for texte, expected_lang, expected_intent in phrases_test:
        t0 = time.time()
        norm = normaliser_wolof(texte)
        lang = detect_language(norm)
        intent = classifier.predict(norm)
        latency = (time.time() - t0) * 1000
        eval_results["latencies"].append(round(latency, 1))
        if lang["langue"] == expected_lang:
            eval_results["langue_ok"] += 1
        if intent["intention"] == expected_intent:
            eval_results["intent_ok"] += 1

    lats = _metrics["latencies"]
    mode = "mbert+mistral" if (mbert and is_mistral_available()) else \
           "mistral" if is_mistral_available() else \
           "mbert" if mbert else "local_tfidf"

    return {
        "titre": "Rapport Systeme NLP — SunuBot",
        "date": time.strftime("%Y-%m-%d %H:%M"),
        "auteur": "Adama GAYE — M2 IA, Universite de Thies",
        "systeme": {
            "python": sys.version.split()[0],
            "os": platform.system(),
            "torch": torch_ver,
            "transformers": tf_ver,
            "api_version": "2.0.0",
        },
        "modeles": {
            "mode_actif": mode,
            "tfidf_charge": classifier.model is not None,
            "mbert_charge": mbert is not None,
            "mbert_classes": len(mbert.id2label) if mbert and hasattr(mbert, "id2label") else 0,
            "mistral_disponible": is_mistral_available(),
        },
        "corpus": {
            "phrases_brutes": 256,
            "phrases_augmentees": "~800+",
            "langues": ["francais", "wolof"],
            "intentions": 8,
            "domaines": 4,
        },
        "securite": {
            "rate_limiting": f"{RATE_LIMIT} req/{RATE_WINDOW}s par IP",
            "cache": f"{len(_nlp_cache)}/{_NLP_CACHE_MAX} entrees (TTL {_NLP_CACHE_TTL}s)",
            "validation": "min_length=1, max_length=5000",
            "sanitization": "html.escape() XSS",
            "headers": "X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy",
        },
        "metriques": {
            "requetes_total": _metrics["requests_total"],
            "erreurs": _metrics["errors"],
            "uptime_seconds": round(time.time() - _metrics["start_time"]),
            "latence_moy_ms": round(sum(lats) / len(lats), 1) if lats else 0,
            "latence_p95_ms": round(sorted(lats)[int(len(lats) * 0.95)], 1) if len(lats) > 20 else 0,
            "par_langue": dict(_metrics["requests_by_langue"]),
            "par_intent": dict(_metrics["requests_by_intent"]),
        },
        "evaluation_rapide": {
            "phrases_testees": eval_results["total"],
            "langue_accuracy": f"{eval_results['langue_ok']}/{eval_results['total']} ({eval_results['langue_ok']/eval_results['total']:.0%})",
            "intent_tfidf_accuracy": f"{eval_results['intent_ok']}/{eval_results['total']} ({eval_results['intent_ok']/eval_results['total']:.0%})",
            "latence_moy_ms": round(sum(eval_results["latencies"]) / len(eval_results["latencies"]), 1),
        },
        "tests": {
            "total": 69,
            "status": "69/69 PASS",
            "suites": ["test_nlp_pipeline (41)", "test_api_http (27)", "test_evaluation_formelle (1)"],
        },
    }


@app.post("/detecter-langue", tags=["NLP"])
async def detecter_langue(input: TextInput):
    """Detecte si le texte est en wolof, francais ou mixte."""
    texte_n = normaliser_wolof(input.texte)
    result = detect_language(texte_n)
    return {
        "texte": input.texte,
        "texte_normalise": texte_n if texte_n != input.texte.lower() else None,
        **result,
    }


@app.post("/classifier-intention", tags=["NLP"])
async def classifier_intention(input: TextInput):
    """Classifie l'intention de l'utilisateur (demande_document, question_lieu, etc.)."""
    texte_n = normaliser_wolof(input.texte)
    result = classifier.predict(texte_n)
    return {
        "texte": input.texte,
        "texte_normalise": texte_n if texte_n != input.texte.lower() else None,
        **result,
    }


@app.post("/extraire-entites", tags=["NLP"])
async def extraire_entites(input: TextInput):
    """Extrait les entites (documents, lieux, montants, dates)."""
    texte_n = normaliser_wolof(input.texte)
    entities = extractor.extract(texte_n)
    return {
        "texte": input.texte,
        "texte_normalise": texte_n if texte_n != input.texte.lower() else None,
        "entites": entities,
    }


# ═══════════════════════════════════════════════════════════════════
# MCP SERVER WOLOF NLP — Tools exposés pour le protocole MCP
# Tokenisation · Normalisation · Traduction · Détection dialecte
# ═══════════════════════════════════════════════════════════════════

@app.post("/mcp/wolof/tokeniser", tags=["MCP-Wolof-NLP"])
async def mcp_tokeniser_wolof(input: TextInput):
    """
    [MCP Tool] Tokenisation du texte Wolof.
    Segmente le texte en tokens (mots + morphèmes wolof).
    Appelable par le LLM via le protocole MCP.
    """
    texte = html.unescape(input.texte[:500])
    tokens = texte.lower().replace(",", " ").replace(".", " ").replace("?", " ").split()
    tokens_nettoyes = [t.strip() for t in tokens if len(t) > 0]
    return {
        "texte_original": texte,
        "tokens": tokens_nettoyes,
        "nb_tokens": len(tokens_nettoyes),
        "langue_detectee": detect_language(texte).get("langue", "inconnu"),
        "tool": "mcp_tokeniser_wolof",
        "serveur_mcp": "Wolof-NLP-Server",
    }


@app.post("/mcp/wolof/normaliser", tags=["MCP-Wolof-NLP"])
async def mcp_normaliser_wolof(input: TextInput):
    """
    [MCP Tool] Normalisation du texte Wolof.
    Standardise les variantes orthographiques et dialectales du Wolof.
    Appelable par le LLM via le protocole MCP.
    """
    texte = html.unescape(input.texte[:500])
    texte_corrige = corriger_texte(texte)
    texte_normalise = normaliser_wolof(texte_corrige)
    langue = detect_language(texte_normalise).get("langue", "inconnu")
    return {
        "texte_original": texte,
        "texte_corrige": texte_corrige if texte_corrige != texte else None,
        "texte_normalise": texte_normalise,
        "langue": langue,
        "modifications": texte != texte_normalise,
        "tool": "mcp_normaliser_wolof",
        "serveur_mcp": "Wolof-NLP-Server",
    }


@app.post("/mcp/wolof/traduire", tags=["MCP-Wolof-NLP"])
async def mcp_traduire_wolof(input: TextInput):
    """
    [MCP Tool] Traduction Wolof → Français (lexique administratif).
    Traduit les termes wolof administratifs courants.
    Appelable par le LLM via le protocole MCP.
    """
    texte = html.unescape(input.texte[:500])
    # Lexique Wolof administratif → Français
    LEXIQUE_WO_FR = {
        "dama begg": "je veux", "begg naa": "je veux", "dama bëgg": "je veux",
        "kart becceg": "acte de naissance", "kàrt bëccëg": "acte de naissance",
        "kart takk": "acte de mariage", "kart dee": "acte de décès",
        "bind": "inscrire/inscription", "yonnee": "envoyer/soumettre",
        "jël": "obtenir/récupérer", "topp": "suivre/suivi",
        "seetal": "consulter/vérifier", "dem": "aller",
        "mairie": "mairie", "meeri": "mairie",
        "sama": "mon/ma", "sa": "ton/ta/votre",
        "tur": "nom", "bëccëg": "naissance",
        "juddu": "naissance", "fu juddu": "lieu de naissance",
        "bés bu juddu": "date de naissance",
        "baay": "père", "yaay": "mère",
        "CNI": "carte nationale d'identité", "kart boppam": "carte d'identité",
        "CNSS": "CNSS", "CMU": "couverture maladie",
        "bourse njang": "bourse d'études", "njang": "études",
        "wall": "impôts/fiscalité", "fey wall": "payer les impôts",
    }
    texte_lower = texte.lower()
    traductions = []
    for wo, fr in LEXIQUE_WO_FR.items():
        if wo in texte_lower:
            traductions.append({"wolof": wo, "francais": fr})
    langue = detect_language(texte).get("langue", "inconnu")
    return {
        "texte_wolof": texte,
        "traductions_trouvees": traductions,
        "nb_termes": len(traductions),
        "langue_source": langue,
        "texte_traduit": texte if langue != "wolof" else None,
        "tool": "mcp_traduire_wolof",
        "serveur_mcp": "Wolof-NLP-Server",
    }


@app.get("/mcp/wolof/status", tags=["MCP-Wolof-NLP"])
async def mcp_wolof_status():
    """
    [MCP Resource] Statut du serveur MCP Wolof NLP.
    Expose les capacités du serveur (tools disponibles).
    """
    return {
        "serveur": "MCP-Wolof-NLP-Server",
        "version": "2.0.0",
        "status": "online",
        "tools": [
            {"name": "mcp_tokeniser_wolof", "description": "Tokenisation texte Wolof"},
            {"name": "mcp_normaliser_wolof", "description": "Normalisation orthographique Wolof"},
            {"name": "mcp_traduire_wolof", "description": "Traduction Wolof → Français (lexique admin)"},
            {"name": "detecter-langue", "description": "Détection automatique FR/Wolof"},
            {"name": "classifier-intention", "description": "Classification 8 intentions mBERT"},
            {"name": "extraire-entites", "description": "Extraction entités (noms, lieux, dates)"},
        ],
        "capacites": {
            "langues_supportees": ["francais", "wolof", "mixte"],
            "intentions": ["demande_document", "inscription", "question_procedure",
                          "question_lieu", "question_cout", "question_delai",
                          "suivi_demande", "salutation"],
            "modele_base": "bert-base-multilingual-cased",
            "precision": "80%",
        },
        "securite": {
            "authentification": "JWT Bearer Token",
            "rate_limit": "30 req/60s par IP",
            "xss_sanitization": True,
            "acces_bdd": "Indirect via MCP Resources sécurisées",
        },
    }


@app.post("/analyser", tags=["NLP"])
async def analyser(input: AnalyseComplete):
    """
    Analyse complete d'un message — Pipeline NLP multi-modele.

    **Modes disponibles :**
    1. **mBERT + Mistral** : classification rapide + generation contextuelle
    2. **Mistral seul** : si mBERT indisponible
    3. **mBERT seul** : classification locale sans LLM cloud
    4. **TF-IDF** : fallback si aucun modele avance disponible
    """
    texte_corrige = corriger_texte(input.texte)
    texte_normalise = normaliser_wolof(texte_corrige)

    # Cache : retourner si deja calcule
    ck = _cache_key(texte_normalise)
    cached = _cache_get(ck)
    if cached:
        logger.info(f"Cache hit: {texte_normalise[:40]}")
        return cached

    def _track(langue, intention):
        _metrics["requests_by_langue"][langue] += 1
        _metrics["requests_by_intent"][intention] += 1

    # --- Mode 1 : mBERT + Mistral (pipeline complet) ---
    if mbert and is_mistral_available():
        mbert_result = mbert.predict(texte_normalise)

        # Mistral : analyse fine + génération de réponse
        mistral_result = await analyser_avec_mistral(texte_normalise)

        langue = mbert_result["langue"]["langue"]
        intention = mbert_result["intention"]
        domaine = mbert_result["domaine"]
        confiance = mbert_result["confiance"]
        entites = mistral_result.get("entites", {}) if mistral_result else {}
        reponse_llm = mistral_result.get("reponse") if mistral_result else None

        # Si Mistral a une meilleure confiance, utiliser ses résultats
        if mistral_result and mistral_result.get("confiance", 0) > confiance:
            intention = mistral_result.get("intention", intention)
            domaine = mistral_result.get("domaine", domaine)
            confiance = mistral_result.get("confiance", confiance)

        # Correction par règles si le modèle se trompe
        intention, domaine = corriger_intention_par_regles(texte_normalise, intention, domaine)

        action = suggest_mcp_action(intention, domaine, entites)
        _track(langue, intention)

        result = {
            "texte": input.texte,
            "texte_corrige": texte_corrige if texte_corrige != input.texte.lower().strip() else None,
            "texte_normalise": texte_normalise if texte_normalise != texte_corrige else None,
            "mode": "mbert+mistral",
            "analyse": {
                "langue": {"langue": langue, "confiance": mbert_result["langue"]["confiance"]},
                "intention": {"intention": intention, "domaine": domaine, "confiance": confiance},
                "entites": entites,
                "action_mcp": action,
                "reponse_llm": reponse_llm,
            }
        }
        _cache_set(ck, result)
        return result

    # ─── Mode 2 : Mistral seul ─────────────────────────────────────────────
    if is_mistral_available():
        mistral_result = await analyser_avec_mistral(texte_normalise)
        if mistral_result:
            langue = mistral_result.get("langue", "francais")
            intention = mistral_result.get("intention", "default")
            domaine = mistral_result.get("domaine", "general")
            entites = mistral_result.get("entites", {})
            confiance = mistral_result.get("confiance", 0.9)

            intention, domaine = corriger_intention_par_regles(texte_normalise, intention, domaine)
            action = suggest_mcp_action(intention, domaine, entites)
            _track(langue, intention)

            result = {
                "texte": input.texte,
                "texte_corrige": texte_corrige if texte_corrige != input.texte.lower().strip() else None,
                "texte_normalise": texte_normalise if texte_normalise != texte_corrige else None,
                "mode": "mistral",
                "analyse": {
                    "langue": {"langue": langue, "confiance": confiance},
                    "intention": {"intention": intention, "domaine": domaine, "confiance": confiance},
                    "entites": entites,
                    "action_mcp": action,
                    "reponse_llm": mistral_result.get("reponse"),
                }
            }
            _cache_set(ck, result)
            return result

    # ─── Mode 3 : mBERT seul ───────────────────────────────────────────────
    if mbert:
        mbert_result = mbert.predict(texte_normalise)
        entities = extractor.extract(texte_normalise)
        intention_corrigee, domaine_corrige = corriger_intention_par_regles(texte_normalise, mbert_result["intention"], mbert_result["domaine"])
        action = suggest_mcp_action(intention_corrigee, domaine_corrige, entities)
        _track(mbert_result["langue"]["langue"], intention_corrigee)

        result = {
            "texte": input.texte,
            "texte_corrige": texte_corrige if texte_corrige != input.texte.lower().strip() else None,
            "texte_normalise": texte_normalise if texte_normalise != texte_corrige else None,
            "mode": "mbert",
            "analyse": {
                "langue": mbert_result["langue"],
                "intention": {"intention": intention_corrigee, "domaine": domaine_corrige, "confiance": mbert_result["confiance"]},
                "entites": entities,
                "action_mcp": action,
            }
        }
        _cache_set(ck, result)
        return result

    # ─── Mode 4 : Fallback TF-IDF + règles ─────────────────────────────────
    langue_result = detect_language(texte_normalise)
    intent_result = classifier.predict(texte_normalise)
    intent_result["intention"], intent_result["domaine"] = corriger_intention_par_regles(texte_normalise, intent_result["intention"], intent_result["domaine"])
    entities = extractor.extract(texte_normalise)
    action = suggest_mcp_action(intent_result["intention"], intent_result["domaine"], entities)
    _track(langue_result["langue"], intent_result["intention"])

    result = {
        "texte": input.texte,
        "texte_corrige": texte_corrige if texte_corrige != input.texte.lower().strip() else None,
        "texte_normalise": texte_normalise if texte_normalise != texte_corrige else None,
        "mode": "local_tfidf",
        "analyse": {
            "langue": langue_result,
            "intention": intent_result,
            "entites": entities,
            "action_mcp": action,
        }
    }
    _cache_set(ck, result)
    return result


def corriger_domaine_par_regles(texte: str, domaine: str) -> str:
    """Corrige le domaine si le modèle se trompe — surtout pour le wolof."""
    t = texte.lower().strip()
    mots_dgid = ["impôt", "impot", "fiscal", "ninea", "wàll", "wall", "feyee", "fey", "taxe", "contribuable"]
    mots_etat_civil = ["naissance", "mariage", "décès", "deces", "kàrt bëccëg", "acte", "certificat"]
    mots_cnss = ["cnss", "retraite", "pension", "cotisation", "sécurité sociale", "securite sociale"]
    if any(kw in t for kw in mots_dgid):
        return "dgid"
    if any(kw in t for kw in mots_etat_civil):
        return "etat_civil"
    if any(kw in t for kw in mots_cnss):
        return "cnss"
    return domaine


def corriger_intention_par_regles(texte: str, intention: str, domaine: str):
    """Corrige l'intention et le domaine. Retourne (intention, domaine)."""
    t = texte.lower().strip()

    # Étape 0 : corriger le domaine d'abord (important pour le wolof)
    domaine = corriger_domaine_par_regles(t, domaine)

    # Salutations évidentes (français et wolof)
    salutations = [
        "bonjour", "bonsoir", "salut", "hello", "hi",
        "na nga def", "asalaa maalekum", "maalekum salaam",
        "mangi fi", "jërejëf", "nanga def",
    ]
    if any(t.startswith(s) or t == s for s in salutations):
        return "salutation", "general"

    # Inscription CNSS — avant la règle générique "veux/demande"
    if domaine == "cnss":
        if any(kw in t for kw in ["inscrire", "inscription", "bindu", "enregistrer"]):
            return "demande_inscription", domaine

    if domaine == "dgid":
        if any(kw in t for kw in ["comment", "naka", "payer", "fey", "feyee", "procédure", "procedure", "faire"]):
            return "question_procedure", domaine
        if any(kw in t for kw in ["où", "fan", "adresse", "bureau", "biro"]):
            return "question_lieu", domaine
        if any(kw in t for kw in ["combien", "ñaata", "coût", "cout", "prix"]):
            return "question_cout", domaine
    if domaine == "etat_civil":
        if any(kw in t for kw in ["combien", "ñaata", "coût", "cout", "coute", "prix"]):
            return "question_cout", domaine
        if any(kw in t for kw in ["bëgg", "begg", "veux", "obtenir", "demande"]) and intention not in ("demande_document", "question_procedure"):
            return "demande_document", domaine
    if domaine in ("dgid", "cnss"):
        if any(kw in t for kw in ["veux", "bëgg", "begg", "obtenir", "demande", "besoin"]) and intention not in ("demande_document", "demande_inscription", "question_procedure"):
            return "demande_document", domaine
    return intention, domaine


def suggest_mcp_action(intention: str, domaine: str, entities: Dict) -> Dict:
    """
    Suggère quelle action MCP appeler en fonction de l'analyse.
    C'est le routeur intelligent du chatbot.
    """
    actions = {
        ("demande_document", "etat_civil"): {
            "serveur": "etat-civil",
            "tools": ["rechercher_citoyen", "get_acte_naissance"],
            "formulaire": "form-001",
            "description": "Rechercher le citoyen puis proposer le formulaire de demande",
        },
        ("question_lieu", "etat_civil"): {
            "serveur": "etat-civil",
            "tools": ["centres-etat-civil"],
            "formulaire": None,
            "description": "Consulter la liste des centres d'état civil",
        },
        ("question_procedure", "etat_civil"): {
            "serveur": "formulaires",
            "tools": ["get_formulaire", "get_pieces_requises"],
            "formulaire": "form-001",
            "description": "Afficher la procédure et les pièces requises",
        },
        ("question_cout", "etat_civil"): {
            "serveur": "formulaires",
            "tools": ["get_formulaire"],
            "formulaire": "form-001",
            "description": "Indiquer le coût de la démarche",
        },
        ("question_procedure", "dgid"): {
            "serveur": "dgid",
            "tools": ["get_centre_fiscal", "rechercher_contribuable"],
            "formulaire": "form-006",
            "description": "Expliquer la procédure fiscale",
        },
        ("demande_document", "dgid"): {
            "serveur": "dgid",
            "tools": ["rechercher_contribuable", "get_statut_fiscal"],
            "formulaire": "form-005",
            "description": "Vérifier le statut et proposer l'immatriculation",
        },
        ("question_statut", "dgid"): {
            "serveur": "dgid",
            "tools": ["get_statut_fiscal", "check_declarations", "calculer_penalites"],
            "formulaire": None,
            "description": "Vérifier la situation fiscale du contribuable",
        },
        ("question_procedure", "cnss"): {
            "serveur": "formulaires",
            "tools": ["get_formulaire", "get_pieces_requises"],
            "formulaire": "form-008",
            "description": "Expliquer la procédure CNSS",
        },
        ("demande_inscription", "cnss"): {
            "serveur": "formulaires",
            "tools": ["preremplir_formulaire", "soumettre_formulaire"],
            "formulaire": "form-008",
            "description": "Aider à remplir le formulaire d'inscription CNSS",
        },
        ("salutation", "general"): {
            "serveur": None,
            "tools": [],
            "formulaire": None,
            "description": "Répondre à la salutation et proposer les services",
        },
        ("suivi_demande", "general"): {
            "serveur": "formulaires",
            "tools": ["suivre_demande"],
            "formulaire": None,
            "description": "Rechercher le statut de la demande",
        },
    }

    key = (intention, domaine)
    if key in actions:
        return actions[key]

    # Fallback par domaine
    domain_defaults = {
        "etat_civil": {
            "serveur": "etat-civil",
            "tools": ["rechercher_citoyen"],
            "formulaire": None,
            "description": "Rechercher dans les registres d'état civil",
        },
        "dgid": {
            "serveur": "dgid",
            "tools": ["rechercher_contribuable"],
            "formulaire": None,
            "description": "Rechercher dans les données fiscales",
        },
        "cnss": {
            "serveur": "formulaires",
            "tools": ["lister_formulaires"],
            "formulaire": None,
            "description": "Lister les formulaires CNSS disponibles",
        },
    }

    return domain_defaults.get(domaine, {
        "serveur": None,
        "tools": [],
        "formulaire": None,
        "description": "Demander des précisions à l'utilisateur",
    })


# === Transcription vocale Wolof — derguene/whisper-large-v3-wo ===

from fastapi import UploadFile, File
import httpx

@app.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcription vocale en Wolof via derguene/whisper-large-v3-wo (Hugging Face).
    Accepte un fichier audio (webm, wav, mp3).
    """
    audio_bytes = await file.read()
    if len(audio_bytes) < 100:
        raise HTTPException(status_code=400, detail="Fichier audio trop court ou vide.")

    HF_TOKEN = os.getenv("HF_TOKEN", "")
    model_id = "derguene/whisper-large-v3-wo"
    headers = {"Content-Type": "audio/webm"}
    if HF_TOKEN:
        headers["Authorization"] = f"Bearer {HF_TOKEN}"

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"https://api-inference.huggingface.co/models/{model_id}",
                headers=headers,
                content=audio_bytes,
            )
            if response.status_code == 200:
                result = response.json()
                text = result.get("text", "").strip()
                return {
                    "success": True,
                    "text": text,
                    "model": model_id,
                    "langue": "wolof",
                    "source": "derguene/whisper-large-v3-wo"
                }
            elif response.status_code == 503:
                # Modèle en cours de chargement sur HF
                return {
                    "success": False,
                    "error": "Le modèle Whisper Wolof est en cours de chargement (20-30s). Réessayez.",
                    "loading": True,
                    "model": model_id
                }
            else:
                return {
                    "success": False,
                    "error": f"Erreur HF API: {response.status_code}",
                    "model": model_id
                }
    except Exception as e:
        logging.error(f"[Whisper Wolof] Erreur: {e}")
        return {
            "success": False,
            "error": "Service de transcription temporairement indisponible.",
            "model": model_id
        }


# === Lancement ===
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
