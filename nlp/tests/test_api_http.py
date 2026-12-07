"""
Tests HTTP de l'API NLP SunuBot — FastAPI TestClient
Teste les vrais endpoints sans avoir besoin d'un serveur lancé.

Usage : cd nlp && python -m pytest tests/test_api_http.py -v
"""

import sys
import os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from fastapi.testclient import TestClient
from api import app

client = TestClient(app)


class TestHealthEndpoint:
    def test_health_ok(self):
        r = client.get("/health")
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "ok"
        assert "modele_tfidf" in data
        assert "modele_mbert" in data
        assert "llm_mistral" in data
        assert "mode" in data

    def test_root(self):
        r = client.get("/")
        assert r.status_code == 200
        data = r.json()
        assert data["service"] == "SunuBot NLP API"
        assert "endpoints" in data


class TestDetecterLangue:
    def test_francais(self):
        r = client.post("/detecter-langue", json={"texte": "Bonjour je veux un acte"})
        assert r.status_code == 200
        assert r.json()["langue"] == "francais"

    def test_wolof(self):
        r = client.post("/detecter-langue", json={"texte": "Na nga def"})
        assert r.status_code == 200
        assert r.json()["langue"] == "wolof"

    def test_champ_texte_present(self):
        r = client.post("/detecter-langue", json={"texte": "test"})
        assert "texte" in r.json()


class TestClassifierIntention:
    def test_demande_document(self):
        r = client.post("/classifier-intention", json={"texte": "Je veux mon acte de naissance"})
        assert r.status_code == 200
        data = r.json()
        assert data["intention"] == "demande_document"
        assert 0 <= data["confiance"] <= 1

    def test_salutation(self):
        r = client.post("/classifier-intention", json={"texte": "Bonjour"})
        assert r.status_code == 200
        assert r.json()["intention"] == "salutation"


class TestExtraireEntites:
    def test_extrait_document(self):
        r = client.post("/extraire-entites", json={"texte": "Je veux un acte de naissance"})
        assert r.status_code == 200
        data = r.json()
        assert "entites" in data
        assert "acte_naissance" in data["entites"]["documents"]

    def test_extrait_montant(self):
        r = client.post("/extraire-entites", json={"texte": "Le timbre coute 500 FCFA"})
        assert r.status_code == 200
        assert len(r.json()["entites"]["montants"]) > 0


class TestAnalyser:
    def test_analyse_francais(self):
        r = client.post("/analyser", json={"texte": "Je veux mon acte de naissance"})
        assert r.status_code == 200
        data = r.json()
        assert "analyse" in data
        assert "langue" in data["analyse"]
        assert "intention" in data["analyse"]
        assert "entites" in data["analyse"]
        assert "action_mcp" in data["analyse"]
        assert data["mode"] in ("mbert+mistral", "mistral", "mbert", "local_tfidf")

    def test_analyse_wolof(self):
        r = client.post("/analyser", json={"texte": "Dama bëgg sama kàrt bëccëg"})
        assert r.status_code == 200
        data = r.json()
        assert data["analyse"]["intention"]["intention"] == "demande_document"
        assert data["analyse"]["intention"]["domaine"] == "etat_civil"

    def test_analyse_salutation(self):
        r = client.post("/analyser", json={"texte": "Bonjour SunuBot"})
        assert r.status_code == 200
        data = r.json()
        assert data["analyse"]["intention"]["intention"] == "salutation"

    def test_analyse_mcp_action(self):
        r = client.post("/analyser", json={"texte": "Je veux mon acte de naissance"})
        data = r.json()
        action = data["analyse"]["action_mcp"]
        assert action["serveur"] is not None
        assert isinstance(action["tools"], list)

    def test_analyse_texte_vide_rejete(self):
        r = client.post("/analyser", json={"texte": ""})
        assert r.status_code == 422

    def test_analyse_texte_long(self):
        r = client.post("/analyser", json={"texte": "Je veux " * 100 + "un acte de naissance"})
        assert r.status_code == 200


class TestValidation:
    def test_missing_texte(self):
        r = client.post("/analyser", json={})
        assert r.status_code == 422

    def test_wrong_method(self):
        r = client.get("/analyser")
        assert r.status_code == 405

    def test_texte_trop_long(self):
        r = client.post("/analyser", json={"texte": "a" * 5001})
        assert r.status_code == 422


class TestMetrics:
    def test_metrics_endpoint(self):
        r = client.get("/metrics")
        assert r.status_code == 200
        data = r.json()
        assert "requests_total" in data
        assert "uptime_seconds" in data
        assert "latency_avg_ms" in data
        assert "by_endpoint" in data
        assert "by_langue" in data
        assert "by_intent" in data

    def test_metrics_cache_info(self):
        r = client.get("/metrics")
        data = r.json()
        assert "cache_size" in data
        assert "cache_max" in data
        assert data["cache_max"] == 500


class TestVersion:
    def test_version_endpoint(self):
        r = client.get("/version")
        assert r.status_code == 200
        data = r.json()
        assert data["api_version"] == "2.0.0"
        assert data["project"] == "SunuBot NLP"
        assert "python" in data
        assert "models" in data
        assert "security" in data

    def test_version_models_info(self):
        r = client.get("/version")
        data = r.json()
        assert data["models"]["tfidf"]["loaded"] is True
        assert isinstance(data["models"]["mistral"]["available"], bool)


class TestRapport:
    def test_rapport_complet(self):
        r = client.get("/rapport")
        assert r.status_code == 200
        data = r.json()
        assert data["titre"] == "Rapport Systeme NLP — SunuBot"
        assert "systeme" in data
        assert "modeles" in data
        assert "corpus" in data
        assert "securite" in data
        assert "metriques" in data
        assert "evaluation_rapide" in data
        assert "tests" in data
        assert data["corpus"]["intentions"] == 8
        assert data["corpus"]["domaines"] == 4


class TestSecurityHeaders:
    def test_security_headers_present(self):
        r = client.get("/health")
        assert r.headers.get("X-Content-Type-Options") == "nosniff"
        assert r.headers.get("X-Frame-Options") == "DENY"
        assert r.headers.get("X-XSS-Protection") == "1; mode=block"

    def test_xss_sanitization(self):
        r = client.post("/detecter-langue", json={"texte": "<script>alert('xss')</script>"})
        assert r.status_code == 200
        data = r.json()
        assert "<script>" not in data.get("texte", "")


class TestBenchmark:
    def test_benchmark_endpoint(self):
        r = client.post("/benchmark", json={"texte": "Je veux mon acte de naissance"})
        assert r.status_code == 200
        data = r.json()
        assert "timings_ms" in data
        assert "total_ms" in data
        assert "resultats" in data
        assert "modeles_actifs" in data
        assert data["timings_ms"]["correction"] >= 0
        assert data["timings_ms"]["detection_langue"] >= 0
        assert data["resultats"]["langue"] in ("francais", "wolof", "mixte")

    def test_benchmark_wolof(self):
        r = client.post("/benchmark", json={"texte": "Dama bëgg sama kàrt bëccëg"})
        assert r.status_code == 200
        assert r.json()["resultats"]["langue"] == "wolof"


class TestCache:
    def test_cache_hit(self):
        payload = {"texte": "Je veux mon acte de naissance"}
        r1 = client.post("/analyser", json=payload)
        r2 = client.post("/analyser", json=payload)
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r1.json()["analyse"]["intention"] == r2.json()["analyse"]["intention"]
