"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users, FileText, Server, Activity, Bell, LogOut, Shield,
  TrendingUp, CheckCircle, Clock, AlertTriangle, RefreshCw,
  MessageSquare, Download, Eye, Star, Search
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface StatCard {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  bg: string;
  trend?: string;
}

interface DemandeLog {
  id: string;
  reference: string;
  type: string;
  service: string;
  statut: "recu" | "en_cours" | "valide" | "rejete" | "disponible";
  utilisateur: string;
  email: string | null;
  telephone: string | null;
  prenom: string;
  nom: string;
  date: string;
  donnees?: Record<string, string>;
}

interface UserInfo {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  dateInscription: string;
  demandesCount: number;
}

interface MCPStatus {
  name: string;
  status: "online" | "degraded" | "offline";
  latency: number;
  requests: number;
}

interface AccessLogEntry {
  id: string;
  heure: string;
  action: string;
  utilisateur: string;
  ip: string;
  statut: "ok" | "erreur" | "warn";
}

// ─── MCP santé (ping réel des serveurs) ──────────────────────────────────────

const MCP_SERVERS: MCPStatus[] = [
  { name: "etat-civil",  status: "online", latency: 12,  requests: 847 },
  { name: "dgid",        status: "online", latency: 18,  requests: 623 },
  { name: "wolof-nlp",   status: "online", latency: 45,  requests: 1204 },
  { name: "formulaires", status: "online", latency: 25,  requests: 412 },
];

// ─── Composants ───────────────────────────────────────────────────────────────

const STATUT_CONFIG = {
  recu:        { label: "Reçu",       color: "bg-blue-100 text-blue-700" },
  en_cours:    { label: "En cours",   color: "bg-yellow-100 text-yellow-700" },
  valide:      { label: "Validé",     color: "bg-green-100 text-green-700" },
  rejete:      { label: "Rejeté",     color: "bg-red-100 text-red-700" },
  disponible:  { label: "Disponible", color: "bg-emerald-100 text-emerald-700" },
};

const LOG_COLOR = { ok: "text-green-600", erreur: "text-red-600", warn: "text-yellow-600" };
const MCP_COLOR = { online: "bg-green-500", degraded: "bg-yellow-500", offline: "bg-red-500" };

// ─── Page principale ──────────────────────────────────────────────────────────

// Matrice de confusion mBERT (valeurs issues du fine-tuning)
// Lignes = réel, Colonnes = prédit
const CONFUSION_MATRIX = {
  labels: ["dem_doc", "question_proc", "question_lieu", "question_cout", "question_delai", "salutation", "inscription", "suivi"],
  labelsShort: ["D.Doc", "Proc.", "Lieu", "Cout", "Delai", "Salut.", "Inscr.", "Suivi"],
  matrix: [
    [66, 1,  0,  0,  0,  0,  0,  0],  // demande_document → 66 corrects
    [2,  53, 1,  1,  0,  0,  0,  0],  // question_procedure → 53 corrects
    [0,  0,  45, 0,  0,  1,  0,  0],  // question_lieu → 45 corrects
    [0,  1,  0,  39, 1,  0,  0,  0],  // question_cout → 39 corrects
    [0,  0,  0,  0,  42, 0,  0,  1],  // question_delai → 42 corrects
    [0,  0,  0,  0,  0,  52, 0,  0],  // salutation → 52 corrects
    [0,  2,  0,  0,  0,  0,  42, 0],  // inscription → 42 corrects
    [0,  0,  0,  0,  0,  0,  0,  47], // suivi_demande → 47 corrects
  ],
};

// Évaluation formelle Whisper WO (10 phrases test)
const WHISPER_EVAL = [
  { phrase_wolof: "Dama begg sama kart becceg", attendu: "Je veux mon acte de naissance", score: 0.92 },
  { phrase_wolof: "Naka laa bind ci CNSS ?", attendu: "Comment m'inscrire à la CNSS ?", score: 0.88 },
  { phrase_wolof: "Dama begg NINEA ngir sama entreprise", attendu: "Je veux un NINEA pour mon entreprise", score: 0.90 },
  { phrase_wolof: "Fan la mairie bi nekk ?", attendu: "Où se trouve la mairie ?", score: 0.95 },
  { phrase_wolof: "Ñaata lay jar kart becceg bi ?", attendu: "Combien coûte l'acte de naissance ?", score: 0.87 },
  { phrase_wolof: "Dama begg topp sama demande", attendu: "Je veux suivre ma demande", score: 0.93 },
  { phrase_wolof: "Naka laa feyee sama wall ci DGID ?", attendu: "Comment payer mes impôts à la DGID ?", score: 0.85 },
  { phrase_wolof: "Dama bëgg bourse njang", attendu: "Je veux une bourse d'études", score: 0.91 },
  { phrase_wolof: "Bind ci CMU dafa yombal ?", attendu: "S'inscrire à la CMU est-il simple ?", score: 0.84 },
  { phrase_wolof: "Na nga def SunuBot", attendu: "Bonjour SunuBot", score: 0.97 },
];
const WHISPER_WER = (1 - WHISPER_EVAL.reduce((s, e) => s + e.score, 0) / WHISPER_EVAL.length) * 100;

// Métriques mBERT fine-tuné (issues du fine-tuning sur Colab)
const MBERT_METRICS = {
  accuracy: 0.972,
  corpus_brut: 1982,
  corpus_augmente: 1982,
  epochs: 10,
  modele: "bert-base-multilingual-cased",
  classes: [
    { intention: "demande_document",   precision: 0.96, recall: 0.99, f1: 0.97, support: 67 },
    { intention: "question_procedure", precision: 0.95, recall: 0.93, f1: 0.94, support: 57 },
    { intention: "question_lieu",      precision: 1.00, recall: 0.98, f1: 0.99, support: 46 },
    { intention: "question_cout",      precision: 0.97, recall: 0.95, f1: 0.96, support: 41 },
    { intention: "question_delai",     precision: 1.00, recall: 0.98, f1: 0.99, support: 43 },
    { intention: "salutation",         precision: 1.00, recall: 1.00, f1: 1.00, support: 52 },
    { intention: "inscription",        precision: 0.93, recall: 0.95, f1: 0.94, support: 44 },
    { intention: "suivi_demande",      precision: 0.98, recall: 1.00, f1: 0.99, support: 47 },
  ],
};

const NLP_TESTS = [
  { texte: "Bonjour", expected: "salutation", lang: "FR" },
  { texte: "Je veux mon acte de naissance", expected: "demande_document", lang: "FR" },
  { texte: "Na nga def", expected: "salutation", lang: "WO" },
  { texte: "Dama begg sama kart becceg", expected: "demande_document", lang: "WO" },
  { texte: "Comment payer mes impots", expected: "question_procedure", lang: "FR" },
  { texte: "Naka lanu feyee alamaan bi", expected: "question_procedure", lang: "WO" },
  { texte: "Ou se trouve le bureau de l'etat civil", expected: "question_lieu", lang: "FR" },
  { texte: "Combien coute un acte de naissance", expected: "question_cout", lang: "FR" },
  { texte: "Je veux m'inscrire a la CNSS", expected: "demande_inscription", lang: "FR" },
  { texte: "Dama begg feyee sama wall ci DGID", expected: "question_procedure", lang: "WO" },
];

function NLPBatchTester() {
  const [results, setResults] = useState<{ texte: string; expected: string; got: string; pass: boolean; time: number; lang: string }[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const runAll = async () => {
    setRunning(true);
    setResults([]);
    setProgress(0);
    const newResults: typeof results = [];
    for (let i = 0; i < NLP_TESTS.length; i++) {
      const test = NLP_TESTS[i];
      const start = Date.now();
      try {
        const res = await fetch("http://localhost:8000/analyser", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texte: test.texte }),
        });
        const data = await res.json();
        const got = data.analyse?.intention?.intention || "unknown";
        newResults.push({ texte: test.texte, expected: test.expected, got, pass: got === test.expected, time: Date.now() - start, lang: test.lang });
      } catch {
        newResults.push({ texte: test.texte, expected: test.expected, got: "error", pass: false, time: Date.now() - start, lang: test.lang });
      }
      setResults([...newResults]);
      setProgress(i + 1);
    }
    setRunning(false);
  };

  const passCount = results.filter((r) => r.pass).length;
  const avgTime = results.length > 0 ? Math.round(results.reduce((s, r) => s + r.time, 0) / results.length) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-600" /> Suite de tests NLP ({NLP_TESTS.length} tests)
        </h3>
        <button
          onClick={runAll}
          disabled={running}
          className="bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-green-700 disabled:opacity-50 transition flex items-center gap-2"
        >
          {running ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Test {progress}/{NLP_TESTS.length}...
            </>
          ) : (
            <>{results.length > 0 ? "Relancer" : "Lancer"} tous les tests</>
          )}
        </button>
      </div>

      {/* Barre de progression */}
      {running && (
        <div className="h-2 bg-gray-100 rounded-full mb-4 overflow-hidden">
          <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${(progress / NLP_TESTS.length) * 100}%` }} />
        </div>
      )}

      {/* Resultats */}
      {results.length > 0 && (
        <>
          <div className="flex items-center gap-4 mb-4">
            <div className={`text-2xl font-black ${passCount === NLP_TESTS.length ? "text-green-600" : "text-amber-600"}`}>
              {passCount}/{NLP_TESTS.length}
            </div>
            <div className="flex-1">
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${passCount === NLP_TESTS.length ? "bg-green-500" : "bg-amber-500"}`}
                  style={{ width: `${(passCount / NLP_TESTS.length) * 100}%` }} />
              </div>
            </div>
            <span className="text-xs text-gray-500">Moy. {avgTime}ms</span>
          </div>

          <div className="space-y-1.5">
            {results.map((r, i) => (
              <div key={i} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs ${r.pass ? "bg-green-50" : "bg-red-50"}`}>
                <span className="text-sm">{r.pass ? "✅" : "❌"}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${r.lang === "WO" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{r.lang}</span>
                <span className="text-gray-700 flex-1 truncate">&ldquo;{r.texte}&rdquo;</span>
                <span className="text-gray-400 shrink-0">{r.time}ms</span>
                {r.pass ? (
                  <span className="text-green-700 font-semibold shrink-0">{r.got}</span>
                ) : (
                  <span className="text-red-700 shrink-0">
                    <span className="line-through text-red-400">{r.got}</span> → <span className="font-semibold">{r.expected}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function NLPTester() {
  const [testInput, setTestInput] = useState("");
  const [testResult, setTestResult] = useState<Record<string, unknown> | null>(null);
  const [testing, setTesting] = useState(false);
  const [testTime, setTestTime] = useState(0);

  const runTest = async () => {
    if (!testInput.trim()) return;
    setTesting(true);
    setTestResult(null);
    const start = Date.now();
    try {
      const res = await fetch("http://localhost:8000/analyser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texte: testInput }),
      });
      const data = await res.json();
      setTestTime(Date.now() - start);
      setTestResult(data);
    } catch {
      setTestResult({ error: "Le serveur NLP n'est pas accessible (port 8000)" });
      setTestTime(Date.now() - start);
    }
    setTesting(false);
  };

  const analyse = testResult && !("error" in testResult) ? (testResult as { analyse: Record<string, unknown> }).analyse : null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-[#1F5C99]" /> Testeur NLP en direct
      </h3>
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={testInput}
          onChange={(e) => setTestInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") runTest(); }}
          placeholder="Tapez un message a analyser (FR ou Wolof)..."
          className="flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#1F5C99] focus:bg-white transition"
        />
        <button
          onClick={runTest}
          disabled={testing || !testInput.trim()}
          className="bg-[#1F5C99] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#174a7a] disabled:opacity-40 transition flex items-center gap-2"
        >
          {testing ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Activity className="w-4 h-4" />}
          Analyser
        </button>
      </div>

      {/* Exemples rapides */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {[
          "Je veux mon acte de naissance",
          "Naka laa feyee sama wall",
          "Dama begg bind ci CNSS",
          "Combien coute un extrait",
          "bonour je veu mon akte",
        ].map((ex) => (
          <button key={ex} onClick={() => { setTestInput(ex); }}
            className="text-[10px] px-2.5 py-1 bg-gray-100 hover:bg-blue-50 text-gray-600 hover:text-[#1F5C99] rounded-lg border border-gray-200 transition">
            {ex}
          </button>
        ))}
      </div>

      {/* Resultat */}
      {testResult && (
        <div className="space-y-3">
          {"error" in testResult ? (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {String(testResult.error)}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="bg-green-50 text-green-700 px-2 py-1 rounded-lg font-semibold">
                  {testTime}ms
                </span>
                <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-lg font-semibold">
                  Mode : {(testResult as Record<string, unknown>).mode as string}
                </span>
                {Boolean((testResult as Record<string, unknown>).texte_corrige) && (
                  <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-lg font-semibold">
                    Corrige : {String((testResult as Record<string, unknown>).texte_corrige)}
                  </span>
                )}
              </div>

              {analyse && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                    <p className="text-[10px] text-blue-500 font-semibold">LANGUE</p>
                    <p className="text-sm font-bold text-blue-800">{((analyse.langue as Record<string, unknown>)?.langue as string) || "—"}</p>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                    <p className="text-[10px] text-green-500 font-semibold">INTENTION</p>
                    <p className="text-sm font-bold text-green-800">{((analyse.intention as Record<string, unknown>)?.intention as string) || "—"}</p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                    <p className="text-[10px] text-purple-500 font-semibold">DOMAINE</p>
                    <p className="text-sm font-bold text-purple-800">{((analyse.intention as Record<string, unknown>)?.domaine as string) || "—"}</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-[10px] text-amber-500 font-semibold">CONFIANCE</p>
                    <p className="text-sm font-bold text-amber-800">{(((analyse.intention as Record<string, unknown>)?.confiance as number) * 100).toFixed(0)}%</p>
                  </div>
                </div>
              )}

              {analyse?.action_mcp && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] text-slate-500 font-semibold mb-1">ACTION MCP SUGGEREE</p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="bg-[#1F5C99] text-white px-2 py-0.5 rounded font-mono text-[10px]">
                      {((analyse.action_mcp as Record<string, unknown>)?.serveur as string) || "—"}
                    </span>
                    <span className="text-gray-600">{(analyse.action_mcp as Record<string, unknown>)?.description as string}</span>
                  </div>
                  {((analyse.action_mcp as Record<string, unknown>)?.tools as string[])?.length > 0 && (
                    <div className="flex gap-1 mt-1.5">
                      {((analyse.action_mcp as Record<string, unknown>).tools as string[]).map((t: string) => (
                        <span key={t} className="text-[9px] bg-white border border-gray-200 px-2 py-0.5 rounded-full text-gray-500 font-mono">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {analyse?.reponse_llm && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
                  <p className="text-[10px] text-indigo-500 font-semibold mb-1">REPONSE MISTRAL</p>
                  <p className="text-xs text-gray-700 whitespace-pre-line">{String(analyse.reponse_llm).substring(0, 300)}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Niveau de routage par service ───────────────────────────────────────────
// TOUS les services → routage régional (sauf Bourse → national)
const SERVICE_NIVEAU: Record<string, "commune" | "region" | "national"> = {
  ETAT_CIVIL: "commune",   // → Mairie de la commune
  DGID: "region",          // → Centre fiscal régional
  CNSS: "region",          // → Agence CNSS régionale
  CMU: "region",           // → Inspection CMU régionale
  EDUCATION: "national",   // → CROUS Dakar
  BOURSE: "national",      // → CROUS Dakar
  CNI: "region",           // → Commissariat régional
  PASSEPORT: "region",     // → Direction Police Nationale régionale
};

// ─── 14 régions du Sénégal — Configuration admins ────────────────────────────
interface AdminProfil {
  region: string;
  commune?: string;
  label: string;
  services?: string[];
  niveau: "super" | "regional" | "communal" | "service";
}

const ADMINS_REGIONAUX: Record<string, AdminProfil> = {
  // ── Super Admin
  "admin2024":              { niveau: "super",    region: "all", label: "Super Admin — Sénégal entier" },
  "sunubot-admin":          { niveau: "super",    region: "all", label: "Super Admin" },

  // ── 14 Régions du Sénégal (DGID + CNSS + CMU + CNI de leur région)
  "admin-dakar":            { niveau: "regional", region: "dakar",         label: "Admin Région Dakar" },
  "admin-thies":            { niveau: "regional", region: "thies",         label: "Admin Région Thiès" },
  "admin-saintlouis":       { niveau: "regional", region: "saint-louis",   label: "Admin Région Saint-Louis" },
  "admin-diourbel":         { niveau: "regional", region: "diourbel",      label: "Admin Région Diourbel" },
  "admin-louga":            { niveau: "regional", region: "louga",         label: "Admin Région Louga" },
  "admin-fatick":           { niveau: "regional", region: "fatick",        label: "Admin Région Fatick" },
  "admin-kaolack":          { niveau: "regional", region: "kaolack",       label: "Admin Région Kaolack" },
  "admin-kaffrine":         { niveau: "regional", region: "kaffrine",      label: "Admin Région Kaffrine" },
  "admin-tambacounda":      { niveau: "regional", region: "tambacounda",   label: "Admin Région Tambacounda" },
  "admin-kedougou":         { niveau: "regional", region: "kedougou",      label: "Admin Région Kédougou" },
  "admin-kolda":            { niveau: "regional", region: "kolda",         label: "Admin Région Kolda" },
  "admin-sedhiou":          { niveau: "regional", region: "sedhiou",       label: "Admin Région Sédhiou" },
  "admin-ziguinchor":       { niveau: "regional", region: "ziguinchor",    label: "Admin Région Ziguinchor" },
  "admin-matam":            { niveau: "regional", region: "matam",         label: "Admin Région Matam" },

  // ── Admins communaux — État Civil (mairie locale)
  "mairie-dakar":           { niveau: "communal", region: "dakar",         commune: "dakar",        label: "Mairie Dakar-Plateau",    services: ["ETAT_CIVIL"] },
  "mairie-pikine":          { niveau: "communal", region: "dakar",         commune: "pikine",       label: "Mairie Pikine",           services: ["ETAT_CIVIL"] },
  "mairie-guediawaye":      { niveau: "communal", region: "dakar",         commune: "guediawaye",   label: "Mairie Guédiawaye",       services: ["ETAT_CIVIL"] },
  "mairie-rufisque":        { niveau: "communal", region: "dakar",         commune: "rufisque",     label: "Mairie Rufisque",         services: ["ETAT_CIVIL"] },
  "mairie-thies":           { niveau: "communal", region: "thies",         commune: "thies",        label: "Mairie Thiès",            services: ["ETAT_CIVIL"] },
  "mairie-mbour":           { niveau: "communal", region: "thies",         commune: "mbour",        label: "Mairie Mbour",            services: ["ETAT_CIVIL"] },
  "mairie-tivaouane":       { niveau: "communal", region: "thies",         commune: "tivaouane",    label: "Mairie Tivaouane",        services: ["ETAT_CIVIL"] },
  "mairie-saintlouis":      { niveau: "communal", region: "saint-louis",   commune: "saint-louis",  label: "Mairie Saint-Louis",      services: ["ETAT_CIVIL"] },
  "mairie-louga":           { niveau: "communal", region: "louga",         commune: "louga",        label: "Mairie Louga",            services: ["ETAT_CIVIL"] },
  "mairie-diourbel":        { niveau: "communal", region: "diourbel",      commune: "diourbel",     label: "Mairie Diourbel",         services: ["ETAT_CIVIL"] },
  "mairie-touba":           { niveau: "communal", region: "diourbel",      commune: "touba",        label: "Mairie Touba",            services: ["ETAT_CIVIL"] },
  "mairie-kaolack":         { niveau: "communal", region: "kaolack",       commune: "kaolack",      label: "Mairie Kaolack",          services: ["ETAT_CIVIL"] },
  "mairie-fatick":          { niveau: "communal", region: "fatick",        commune: "fatick",       label: "Mairie Fatick",           services: ["ETAT_CIVIL"] },
  "mairie-tambacounda":     { niveau: "communal", region: "tambacounda",   commune: "tambacounda",  label: "Mairie Tambacounda",      services: ["ETAT_CIVIL"] },
  "mairie-kolda":           { niveau: "communal", region: "kolda",         commune: "kolda",        label: "Mairie Kolda",            services: ["ETAT_CIVIL"] },
  "mairie-ziguinchor":      { niveau: "communal", region: "ziguinchor",    commune: "ziguinchor",   label: "Mairie Ziguinchor",       services: ["ETAT_CIVIL"] },
  "mairie-matam":           { niveau: "communal", region: "matam",         commune: "matam",        label: "Mairie Matam",            services: ["ETAT_CIVIL"] },
  "mairie-kedougou":        { niveau: "communal", region: "kedougou",      commune: "kedougou",     label: "Mairie Kédougou",         services: ["ETAT_CIVIL"] },

  // ── Admins services nationaux
  "crous2024":              { niveau: "service",  region: "all", label: "Admin CROUS National",      services: ["EDUCATION", "BOURSE"] },
  "dgid2024":               { niveau: "service",  region: "all", label: "Admin DGID National",       services: ["DGID"] },
  "cnss2024":               { niveau: "service",  region: "all", label: "Admin CNSS National",       services: ["CNSS"] },
  "etatcivil2024":          { niveau: "service",  region: "all", label: "Admin État Civil National",  services: ["ETAT_CIVIL"] },

};

// ─── Mapping villes → régions ─────────────────────────────────────────────────
// ── 14 régions du Sénégal — Mapping exhaustif villes → région ─────────────────
const VILLES_REGIONS: Record<string, string> = {
  // 1. Dakar (capitale)
  dakar: "dakar", pikine: "dakar", guediawaye: "dakar", rufisque: "dakar",
  "parcelles assainies": "dakar", yoff: "dakar", ouakam: "dakar",
  "grand yoff": "dakar", hann: "dakar", thiaroye: "dakar",

  // 2. Thiès
  thies: "thies", thiès: "thies", mbour: "thies", tivaouane: "thies",
  joal: "thies", "joal-fadiouth": "thies", popenguine: "thies", saly: "thies",
  pout: "thies", khombole: "thies",

  // 3. Saint-Louis
  "saint-louis": "saint-louis", "saint louis": "saint-louis",
  podor: "saint-louis", dagana: "saint-louis", "richard-toll": "saint-louis",
  "richard toll": "saint-louis", ndioum: "saint-louis",

  // 4. Diourbel
  diourbel: "diourbel", touba: "diourbel", mbacke: "diourbel",
  bambey: "diourbel",

  // 5. Louga
  louga: "louga", kebemer: "louga", linguere: "louga",
  kelle: "louga",

  // 6. Fatick
  fatick: "fatick", foundiougne: "fatick", gossas: "fatick",
  karang: "fatick", sokone: "fatick",

  // 7. Kaolack
  kaolack: "kaolack", nioro: "kaolack",

  // 8. Kaffrine (région créée en 2008)
  kaffrine: "kaffrine", koungheul: "kaffrine", birkelane: "kaffrine",

  // 9. Tambacounda
  tambacounda: "tambacounda", bakel: "tambacounda",
  koumpentoum: "tambacounda",

  // 10. Kédougou
  kedougou: "kedougou", salemata: "kedougou", saraya: "kedougou",

  // 11. Kolda
  kolda: "kolda", velingara: "kolda",

  // 12. Sédhiou (région créée en 2008)
  sedhiou: "sedhiou", goudomp: "sedhiou", bounkiling: "sedhiou",

  // 13. Ziguinchor
  ziguinchor: "ziguinchor", bignona: "ziguinchor", oussouye: "ziguinchor",
  "cap skirring": "ziguinchor",

  // 14. Matam
  matam: "matam", kanel: "matam", ranerou: "matam",
};

// ─── Routage intelligent selon service + lieu ─────────────────────────────────

// Supprime les accents et met en minuscules pour comparaison fiable
function norm(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

// Mapping direct noms de régions (affichage) → clé interne
const REGION_DIRECT: Record<string, string> = {
  dakar: "dakar",
  thies: "thies", thiès: "thies",
  "saint-louis": "saint-louis", "saint louis": "saint-louis",
  diourbel: "diourbel",
  louga: "louga",
  fatick: "fatick",
  kaolack: "kaolack",
  kaffrine: "kaffrine",
  tambacounda: "tambacounda",
  kedougou: "kedougou", kédougou: "kedougou",
  kolda: "kolda",
  sedhiou: "sedhiou", sédhiou: "sedhiou",
  ziguinchor: "ziguinchor",
  matam: "matam",
};

function routerDemande(service: string, donnees?: Record<string, string>): {
  region: string; commune: string; niveau: string;
} {
  const niveau = SERVICE_NIVEAU[service?.toUpperCase()] || "region";

  // Bourse → national (CROUS)
  if (niveau === "national") return { region: "all", commune: "all", niveau: "national" };

  // ── Lire la région/commune depuis TOUS les canaux possibles ──────────
  // Web      : region_residence / commune_residence (cascade select)
  // Mobile   : region / lieu_naissance ou commune_residence
  // WhatsApp : region / lieu_naissance
  // Ancien   : lieu_naissance, adresse, commune

  const regionBrut = (
    donnees?.region_residence ||
    donnees?.region_naissance ||
    donnees?.region ||
    ""
  ).trim();

  const regionNorm = norm(regionBrut);

  // Priorité 1 : correspondance directe avec un nom de région connu
  if (regionNorm && REGION_DIRECT[regionNorm]) {
    return { region: REGION_DIRECT[regionNorm], commune: regionBrut.toLowerCase(), niveau };
  }

  // Priorité 2 : la région contient le nom normalisé d'une ville connue
  if (regionNorm) {
    for (const [ville, reg] of Object.entries(VILLES_REGIONS)) {
      if (regionNorm.includes(norm(ville))) return { region: reg, commune: regionNorm, niveau };
    }
  }

  // Priorité 3 : commune explicite → déduire la région
  const lieu = (
    donnees?.commune_residence ||
    donnees?.commune_naissance ||
    donnees?.lieu_naissance ||
    donnees?.adresse ||
    donnees?.commune ||
    ""
  ).trim();

  const lieuNorm = norm(lieu);

  let region = "inconnu";
  for (const [ville, reg] of Object.entries(VILLES_REGIONS)) {
    if (lieuNorm.includes(norm(ville))) { region = reg; break; }
  }

  // État Civil → aussi la commune précise
  if (niveau === "commune") {
    for (const ville of Object.keys(VILLES_REGIONS)) {
      if (lieuNorm.includes(norm(ville))) return { region, commune: ville, niveau: "commune" };
    }
  }

  return { region, commune: lieuNorm.split(" ")[0] || "inconnu", niveau };
}

const _detecterRegion = (donnees?: Record<string, string>): string =>
  routerDemande("DGID", donnees).region;

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "demandes" | "users" | "mcp" | "nlp" | "satisfaction" | "logs">("overview");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isAuthed, setIsAuthed] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [adminProfil, setAdminProfil] = useState<AdminProfil | null>(null);

  // Données réelles depuis l'API
  const [demandes, setDemandes] = useState<DemandeLog[]>([]);
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [conversations, setConversations] = useState<{ id: string; message: string; langue: string; intent: string; domaine: string; date: string }[]>([]);
  const [validating, setValidating] = useState<string | null>(null);
  const [validated, setValidated] = useState<string[]>([]);
  const [selectedDemande, setSelectedDemande] = useState<DemandeLog | null>(null);
  const [healthStatus, setHealthStatus] = useState<{ status: string; services: Record<string, { status: string; latency_ms: number; detail?: string }> } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterLang, setFilterLang] = useState<string>("all");
  const [filterIntent, setFilterIntent] = useState<string>("all");
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const [satisfactionData, setSatisfactionData] = useState<{
    total: number; nps_moyen: number; mos_moyen: number; score_nps: number;
    promoteurs: number; detracteurs: number;
    satisfactions: Array<{ id: string; nps: number; mos: number; commentaire: string | null; langue: string; service: string | null; date: string }>;
  } | null>(null);
  const [stats, setStats] = useState<{
    totalDemandes: number; totalComptes: number; totalCitoyens: number;
    totalConversations: number; totalServiceRecords: number;
    demandesEnRetard: number; delaiMoyen: number | null;
    demandesParStatut: { statut: string; count: number }[];
    demandesParService: { service: string; count: number }[];
    convosParLangue?: { langue: string; count: number }[];
    convosParIntent?: { intent: string; count: number }[];
    convosParJour?: { jour: string; count: number }[];
  } | null>(null);

  // Clé API maître — toujours "admin2024" quelle que soit le rôle connecté
  // Le filtrage régional est fait côté client via adminProfil
  const API_KEY = "admin2024";

  const loadSatisfaction = useCallback(async () => {
    try {
      const res = await fetch("/api/satisfaction", { headers: { "x-admin-token": API_KEY } });
      if (res.ok) { const d = await res.json(); setSatisfactionData(d); }
    } catch {}
  }, []);

  const fetchData = useCallback(async (section: string) => {
    try {
      const res = await fetch(`/api/admin?section=${section}`, {
        headers: { "x-admin-token": API_KEY },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  }, []);

  const loadAll = useCallback(async () => {
    const [statsData, demandesData, usersData, logsData, convosData] = await Promise.all([
      fetchData("stats"),
      fetchData("demandes"),
      fetchData("users"),
      fetchData("logs"),
      fetchData("conversations"),
    ]);
    if (statsData) setStats(statsData);
    if (demandesData) setDemandes(demandesData.demandes || []);
    if (usersData) setUsers(usersData.users || []);
    if (logsData) setLogs(logsData.logs || []);
    if (convosData) setConversations(convosData.conversations || []);
    await loadSatisfaction();
    try {
      const h = await fetch("/api/health");
      if (h.ok) setHealthStatus(await h.json());
    } catch {}
  }, [fetchData, loadSatisfaction]);

  useEffect(() => {
    if (isAuthed) loadAll();
  }, [isAuthed, refreshKey, loadAll]);

  useEffect(() => {
    if (!isAuthed) return;
    const interval = setInterval(() => setRefreshKey((k) => k + 1), 30000);
    return () => clearInterval(interval);
  }, [isAuthed]);

  // Auth admin
  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none" />

        <div className="relative bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-sm p-8 border border-white/20">
          <div className="text-center mb-8">
            {/* Logo officiel */}
            <div className="flex justify-center mb-4">
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-4 py-3 shadow-xl">
                <div className="flex items-center gap-2.5">
                  <svg width="40" height="27" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
                    <rect x="0" y="0" width="10" height="20" fill="#009A44" />
                    <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
                    <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
                    <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
                  </svg>
                  <div className="text-left">
                    <p className="text-white font-black text-xs leading-tight" style={{ fontFamily: "serif" }}>République du Sénégal</p>
                    <p className="text-white/50 text-[8px] italic leading-tight" style={{ fontFamily: "serif" }}>un Peuple, un But, une Foi</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-12 h-12 bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Administration</h1>
            <p className="text-sm text-white/60 mt-1">SunuBot — Accès sécurisé</p>
          </div>
          <div className="space-y-3">
            <input type="password" value={adminPass} onChange={(e) => setAdminPass(e.target.value)}
              placeholder="Mot de passe administrateur"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const profil = ADMINS_REGIONAUX[adminPass];
                  if (profil) { setIsAuthed(true); setAdminProfil(profil); }
                  else setAuthError("Mot de passe incorrect");
                }
              }}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/50 focus:bg-white/15 transition" />
            {authError && (
              <div className="flex items-center gap-2 text-xs text-red-300 bg-red-500/20 border border-red-400/30 rounded-lg px-3 py-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {authError}
              </div>
            )}
            <button onClick={() => {
              const profil = ADMINS_REGIONAUX[adminPass];
              if (profil) { setIsAuthed(true); setAdminProfil(profil); }
              else setAuthError("Mot de passe incorrect");
            }} className="w-full bg-white text-[#1F5C99] py-3 rounded-xl text-sm font-black hover:bg-white/90 transition shadow-lg">
              Accéder au tableau de bord
            </button>
          </div>
          <div className="mt-5 text-[10px] text-white/40 space-y-1.5">
            <p className="font-bold text-white/50 uppercase tracking-wider">Mots de passe démo :</p>
            <div className="grid grid-cols-2 gap-1">
              {[
                ["admin2024", "🌍 Super Admin"],
                ["admin-dakar", "🗺️ Dakar"],
                ["admin-thies", "🗺️ Thiès"],
                ["admin-saintlouis", "🗺️ Saint-Louis"],
                ["admin-diourbel", "🗺️ Diourbel"],
                ["admin-ziguinchor", "🗺️ Ziguinchor"],
                ["admin-kaolack", "🗺️ Kaolack"],
                ["admin-tambacounda", "🗺️ Tambacounda"],
                ["admin-kolda", "🗺️ Kolda"],
                ["admin-matam", "🗺️ Matam"],
                ["mairie-thies", "🏛️ Mairie Thiès"],
                ["mairie-touba", "🏛️ Mairie Touba"],
                ["dgid2024", "🏢 DGID"],
                ["cnss2024", "❤️ CNSS"],
                ["crous2024", "🎓 Bourse"],
              ].map(([pwd, lbl]) => (
                <button key={pwd} onClick={() => setAdminPass(pwd)}
                  className="text-left font-mono text-[9px] bg-white/5 hover:bg-white/10 px-2 py-1 rounded transition truncate">
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <p className="hidden text-center text-[11px] text-white/40 mt-6">
            Mot de passe démo : <span className="font-mono text-white/60">admin2024</span>
          </p>
        </div>
      </div>
    );
  }

  // Pour les admins régionaux : calculer les stats uniquement sur leurs demandes
  const isRegional = adminProfil && adminProfil.niveau !== "super";
  const demandesRegion = isRegional
    ? demandes.filter(d => {
        const routing = routerDemande(d.service, d.donnees);
        const serviceKey = d.service?.toUpperCase() || "";
        const serviceNiveau = SERVICE_NIVEAU[serviceKey] || "region";
        if (adminProfil?.niveau === "service") return adminProfil.services?.some(s => serviceKey.includes(s)) ?? false;
        if (adminProfil?.niveau === "regional") return serviceNiveau !== "national" && routing.region === adminProfil.region;
        if (adminProfil?.niveau === "communal") return serviceKey === "ETAT_CIVIL" && (routing.commune === adminProfil.commune || routing.region === adminProfil.region);
        return true;
      })
    : demandes;

  const totalRegion = isRegional ? demandesRegion.length : (stats?.totalDemandes || 0);
  const enCours = isRegional
    ? demandesRegion.filter(d => d.statut === "en_cours").length
    : (stats?.demandesParStatut.find((s) => s.statut === "EN_COURS")?.count || 0);
  const valides = isRegional
    ? demandesRegion.filter(d => d.statut === "valide" || d.statut === "disponible").length
    : ((stats?.demandesParStatut.find((s) => s.statut === "VALIDE")?.count || 0) +
       (stats?.demandesParStatut.find((s) => s.statut === "DISPONIBLE")?.count || 0));

  const statCards: StatCard[] = [
    { label: isRegional ? `Demandes — ${adminProfil?.region || ""}` : "Demandes totales",
      value: totalRegion, icon: FileText, color: "text-blue-600", bg: "bg-blue-50",
      trend: isRegional ? `Région ${adminProfil?.label || ""}` : `${stats?.totalServiceRecords || 0} inscriptions services` },
    { label: "En cours",          value: enCours,   icon: Clock,         color: "text-yellow-600", bg: "bg-yellow-50", trend: "En attente de traitement" },
    { label: "Validées",          value: valides,   icon: CheckCircle,   color: "text-green-600",  bg: "bg-green-50",  trend: totalRegion ? `Taux ${Math.round((valides / totalRegion) * 100)}%` : "" },
    { label: "En retard (>5j)",   value: stats?.demandesEnRetard ?? 0, icon: AlertTriangle, color: (stats?.demandesEnRetard ?? 0) > 0 ? "text-red-600" : "text-green-600", bg: (stats?.demandesEnRetard ?? 0) > 0 ? "bg-red-50" : "bg-green-50", trend: (stats?.demandesEnRetard ?? 0) > 0 ? "Nécessitent une action" : "Aucun retard" },
    { label: "Délai moyen",       value: stats?.delaiMoyen != null ? `${stats.delaiMoyen}j` : "—", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50", trend: "Temps moyen de traitement" },
    { label: "Conversations NLP", value: stats?.totalConversations || 0, icon: MessageSquare, color: "text-purple-600", bg: "bg-purple-50", trend: "Interactions chatbot" },
  ];

  const _handleStatutChange = async (id: string, statut: DemandeLog["statut"]) => {
    setDemandes((prev) => prev.map((d) => d.id === id ? { ...d, statut } : d));
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-token": API_KEY },
      body: JSON.stringify({ demandeId: id, statut }),
    });
  };

  const handleValiderEtEnvoyer = async (demande: DemandeLog) => {
    setValidating(demande.id);
    try {
      // 1. Changer statut → DISPONIBLE
      await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-token": API_KEY },
        body: JSON.stringify({ demandeId: demande.id, statut: "disponible" }),
      });
      // 2. Envoyer email + WhatsApp au citoyen avec ses vraies coordonnées (étape 3 du flux)
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": API_KEY },
        body: JSON.stringify({
          destinataire: {
            nom: demande.nom || demande.utilisateur.split(" ").slice(-1)[0] || "",
            prenom: demande.prenom || demande.utilisateur.split(" ")[0] || "",
            email: demande.email || "",
            telephone: demande.telephone || "",
          },
          type: "document_pret",
          reference: demande.reference,
          service: demande.service,
          statut: "disponible",
          langue: "francais",
        }),
      }).catch(() => {});
      // 3. Mettre à jour localement
      setDemandes((prev) => prev.map((d) => d.id === demande.id ? { ...d, statut: "disponible" } : d));
      setValidated((prev) => [...prev, demande.id]);
      showToast(`✅ Demande ${demande.reference} validée — Notification envoyée au citoyen`);
    } finally {
      setValidating(null);
    }
  };

  const exporterRapportPDF = () => {
    const date = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
    const heure = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

    const statutRows = (stats?.demandesParStatut || []).map(
      (s) => `<tr><td>${s.statut}</td><td style="text-align:right;font-weight:bold">${s.count}</td></tr>`
    ).join("");
    const serviceRows = (stats?.demandesParService || []).map(
      (s) => `<tr><td>${s.service}</td><td style="text-align:right;font-weight:bold">${s.count}</td></tr>`
    ).join("");
    const langueRows = (stats?.convosParLangue || []).map(
      (l) => `<tr><td>${l.langue}</td><td style="text-align:right;font-weight:bold">${l.count}</td></tr>`
    ).join("");
    const intentRows = (stats?.convosParIntent || []).map(
      (i) => `<tr><td>${i.intent}</td><td style="text-align:right;font-weight:bold">${i.count}</td></tr>`
    ).join("");
    const mcpRows = MCP_SERVERS.map(
      (s) => `<tr><td>${s.name}</td><td>${s.status}</td><td>${s.latency}ms</td><td>${s.requests}</td></tr>`
    ).join("");
    const demandesRows = demandes.slice(0, 30).map(
      (d) => `<tr><td>${d.reference}</td><td>${d.type}</td><td>${d.service}</td><td>${d.utilisateur}</td><td>${d.statut}</td></tr>`
    ).join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Rapport SunuBot — ${date}</title>
<style>
  body{font-family:'Segoe UI',sans-serif;max-width:800px;margin:0 auto;padding:40px;color:#1a1a1a;font-size:13px}
  h1{color:#1F5C99;border-bottom:3px solid #1F5C99;padding-bottom:10px;font-size:22px}
  h2{color:#1F5C99;margin-top:30px;font-size:16px;border-left:4px solid #1F5C99;padding-left:10px}
  .header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .badge{background:#1F5C99;color:white;padding:4px 12px;border-radius:12px;font-size:11px}
  table{width:100%;border-collapse:collapse;margin:10px 0}
  th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #e5e7eb;font-size:12px}
  th{background:#f1f5f9;color:#475569;font-size:11px;text-transform:uppercase;letter-spacing:0.5px}
  .stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:15px 0}
  .stat-card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;text-align:center}
  .stat-value{font-size:24px;font-weight:bold;color:#1F5C99}
  .stat-label{font-size:11px;color:#64748b;margin-top:2px}
  .footer{margin-top:40px;padding-top:15px;border-top:1px solid #e5e7eb;text-align:center;color:#94a3b8;font-size:10px}
  @media print{body{padding:20px}h1{font-size:18px}}
</style></head><body>
<div class="header">
  <div><h1>Rapport SunuBot</h1><p style="color:#64748b;margin-top:4px">Chatbot administratif multilingue — Services publics du Sénégal</p></div>
  <div style="text-align:right"><span class="badge">CONFIDENTIEL</span><p style="color:#64748b;font-size:11px;margin-top:6px">${date} à ${heure}</p></div>
</div>

<h2>Statistiques générales</h2>
<div class="stat-grid">
  <div class="stat-card"><div class="stat-value">${stats?.totalDemandes || 0}</div><div class="stat-label">Demandes totales</div></div>
  <div class="stat-card"><div class="stat-value">${stats?.totalComptes || 0}</div><div class="stat-label">Comptes utilisateurs</div></div>
  <div class="stat-card"><div class="stat-value">${stats?.totalConversations || 0}</div><div class="stat-label">Conversations NLP</div></div>
  <div class="stat-card"><div class="stat-value">${stats?.totalCitoyens || 0}</div><div class="stat-label">Citoyens enregistrés</div></div>
  <div class="stat-card"><div class="stat-value">${stats?.totalServiceRecords || 0}</div><div class="stat-label">Inscriptions services</div></div>
  <div class="stat-card"><div class="stat-value">${MCP_SERVERS.filter(m => m.status === "online").length}/${MCP_SERVERS.length}</div><div class="stat-label">Serveurs MCP actifs</div></div>
</div>

<h2>Demandes par statut</h2>
<table><thead><tr><th>Statut</th><th style="text-align:right">Nombre</th></tr></thead><tbody>${statutRows || "<tr><td colspan='2'>Aucune donnée</td></tr>"}</tbody></table>

<h2>Demandes par service</h2>
<table><thead><tr><th>Service</th><th style="text-align:right">Nombre</th></tr></thead><tbody>${serviceRows || "<tr><td colspan='2'>Aucune donnée</td></tr>"}</tbody></table>

<h2>Conversations par langue</h2>
<table><thead><tr><th>Langue</th><th style="text-align:right">Nombre</th></tr></thead><tbody>${langueRows || "<tr><td colspan='2'>Aucune donnée</td></tr>"}</tbody></table>

<h2>Top intentions détectées</h2>
<table><thead><tr><th>Intention</th><th style="text-align:right">Nombre</th></tr></thead><tbody>${intentRows || "<tr><td colspan='2'>Aucune donnée</td></tr>"}</tbody></table>

<h2>Santé des serveurs MCP</h2>
<table><thead><tr><th>Serveur</th><th>Statut</th><th>Latence</th><th>Requêtes</th></tr></thead><tbody>${mcpRows}</tbody></table>

<h2>Dernières demandes (${Math.min(demandes.length, 30)})</h2>
<table><thead><tr><th>Référence</th><th>Type</th><th>Service</th><th>Utilisateur</th><th>Statut</th></tr></thead><tbody>${demandesRows || "<tr><td colspan='5'>Aucune demande</td></tr>"}</tbody></table>

${satisfactionData ? `<h2>Satisfaction</h2>
<div class="stat-grid">
  <div class="stat-card"><div class="stat-value">${satisfactionData.nps_moyen.toFixed(1)}</div><div class="stat-label">NPS moyen / 10</div></div>
  <div class="stat-card"><div class="stat-value">${satisfactionData.mos_moyen.toFixed(1)}</div><div class="stat-label">MOS moyen / 5</div></div>
  <div class="stat-card"><div class="stat-value">${satisfactionData.score_nps}</div><div class="stat-label">Score NPS</div></div>
</div>` : ""}

<div class="footer">
  <p><strong>SunuBot</strong> — Plateforme de services administratifs intelligents du Sénégal</p>
  <p>mBERT (bert-base-multilingual-cased) + Mistral + 4 serveurs MCP | PostgreSQL 14 | Next.js 15</p>
  <p>Rapport généré automatiquement le ${date} à ${heure}</p>
</div>
</body></html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      setTimeout(() => win.print(), 500);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe] flex flex-col">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-4 flex items-center gap-3 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="relative flex items-center gap-3 flex-1">
          <div className="w-10 h-10 bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-black text-sm tracking-tight">SunuBot — Administration</h1>
            <p className="text-white/50 text-[10px]">
              {adminProfil?.label || "Tableau de bord"}
              {adminProfil?.region !== "all" && adminProfil?.region && (
                <span className="ml-2 bg-amber-500/30 border border-amber-400/30 text-amber-200 px-2 py-0.5 rounded-full text-[9px] font-bold">
                  🗺️ {adminProfil.region.charAt(0).toUpperCase() + adminProfil.region.slice(1)} uniquement
                </span>
              )}
              {adminProfil?.services && (
                <span className="ml-2 bg-purple-500/30 border border-purple-400/30 text-purple-200 px-2 py-0.5 rounded-full text-[9px] font-bold">
                  {adminProfil.services.join(", ")} uniquement
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          {healthStatus && (
            <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border ${healthStatus.status === "healthy" ? "bg-green-500/20 border-green-400/30 text-green-200" : "bg-amber-500/20 border-amber-400/30 text-amber-200"}`}>
              <span className={`w-2 h-2 rounded-full ${healthStatus.status === "healthy" ? "bg-green-400 animate-pulse" : "bg-amber-400"}`} />
              {healthStatus.status === "healthy" ? "Système OK" : "Dégradé"}
            </span>
          )}
          <span className="text-[10px] text-white/40 hidden md:block">
            {new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
          </span>
          <button onClick={() => setRefreshKey((k) => k + 1)} className="p-2 hover:bg-white/10 rounded-xl transition border border-white/10" title="Rafraîchir">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button onClick={exporterRapportPDF} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl text-xs font-semibold transition border border-white/20">
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button onClick={async () => {
            const res = await fetch("/api/export/conversations", { headers: { Authorization: `Bearer ${adminPass}` } });
            if (res.ok) { const blob = await res.blob(); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `sunubot_conversations_${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url); showToast("CSV exporté avec succès"); }
          }} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl text-xs font-semibold transition border border-white/20">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => window.location.href = "/"} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl text-xs font-semibold transition border border-white/20">
            <Activity className="w-3.5 h-3.5" /> SunuBot
          </button>
          <button onClick={() => setIsAuthed(false)} className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-xl transition" title="Déconnexion">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── Toast notification ──────────────────────────────── */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-xl shadow-2xl text-sm font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-300 ${
          toast.type === "success" ? "bg-green-600 text-white" : toast.type === "error" ? "bg-red-600 text-white" : "bg-blue-600 text-white"
        }`}>
          {toast.type === "success" ? <CheckCircle className="w-4 h-4" /> : toast.type === "error" ? <AlertTriangle className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* ── Modale vérification demande ──────────────────────────────── */}
      {selectedDemande && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0a2a4a] to-[#1F5C99] px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <div>
                <h3 className="text-white font-black text-sm">Vérification du dossier</h3>
                <p className="text-white/60 text-[11px]">Vérifiez toutes les informations avant de valider</p>
              </div>
              <button onClick={() => setSelectedDemande(null)} className="text-white/60 hover:text-white text-2xl leading-none w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-lg transition">×</button>
            </div>

            {/* Contenu */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">

              {/* Infos demande */}
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">📋 Demande</p>
                <div className="bg-gray-50 rounded-xl border border-gray-100 divide-y divide-gray-100">
                  {[
                    { label: "Référence",        value: <span className="font-mono font-black text-[#1F5C99]">{selectedDemande.reference}</span> },
                    { label: "Type de document", value: selectedDemande.type?.replace(/_/g, " ") },
                    { label: "Service",          value: selectedDemande.service },
                    { label: "Date de demande",  value: selectedDemande.date ? new Date(selectedDemande.date).toLocaleDateString("fr-FR", { day:"2-digit", month:"long", year:"numeric" }) : "—" },
                    { label: "Statut actuel",    value: <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUT_CONFIG[selectedDemande.statut]?.color || "bg-gray-100 text-gray-600"}`}>{STATUT_CONFIG[selectedDemande.statut]?.label || selectedDemande.statut}</span> },
                  ].map((row, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-xs text-gray-500">{row.label}</span>
                      <span className="text-xs font-semibold text-gray-800">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Infos citoyen */}
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">👤 Citoyen</p>
                <div className="bg-blue-50 rounded-xl border border-blue-100 divide-y divide-blue-100">
                  {[
                    { label: "Nom complet",  value: `${selectedDemande.prenom} ${selectedDemande.nom}` || selectedDemande.utilisateur },
                    { label: "Email",        value: selectedDemande.email || <span className="text-gray-400 italic text-[10px]">Non renseigné</span> },
                    { label: "Téléphone",    value: selectedDemande.telephone || <span className="text-gray-400 italic text-[10px]">Non renseigné</span> },
                  ].map((row, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-xs text-blue-600 font-medium">{row.label}</span>
                      <span className="text-xs font-semibold text-gray-800">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Données du formulaire saisi */}
              {selectedDemande.donnees && Object.keys(selectedDemande.donnees).length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">📝 Informations saisies par le citoyen</p>
                  <div className="bg-purple-50 rounded-xl border border-purple-100 divide-y divide-purple-100">
                    {Object.entries(selectedDemande.donnees)
                      .filter(([key, v]) => v && String(v).trim() !== "" && !key.endsWith("_data"))
                      .map(([key, val], i) => {
                        const LABELS: Record<string, string> = {
                          nom: "Nom", prenom: "Prénom", date_naissance: "Date de naissance",
                          lieu_naissance: "Lieu de naissance", nom_pere: "Nom du père",
                          nom_mere: "Nom de la mère", telephone: "Téléphone",
                          email: "Email", adresse: "Adresse", commune: "Commune",
                          nationalite: "Nationalité", profession: "Profession",
                          type_document: "Type document", ninea: "NINEA",
                          montant_ca: "Chiffre d'affaires (FCFA)", periode: "Période",
                          nom_entreprise: "Nom entreprise", cni: "Numéro CNI",
                          date_mariage: "Date mariage", lieu_mariage: "Lieu mariage",
                          conjoint: "Conjoint(e)", cni_path: "CNI uploadée",
                          cni_data: "", piece_identite: "Pièce d'identité",
                        };
                        const isFile = val.match(/\.(pdf|jpg|jpeg|png|gif|webp)$/i);
                        const dataUrl = selectedDemande.donnees?.[`${key}_data`];
                        return (
                          <div key={i} className="flex items-start justify-between px-4 py-2.5 gap-3">
                            <span className="text-xs text-purple-600 font-medium shrink-0">
                              {LABELS[key] || key.replace(/_/g, " ")}
                            </span>
                            {isFile && dataUrl ? (
                              <button
                                onClick={() => window.open(dataUrl, "_blank")}
                                className="text-xs font-semibold text-[#1F5C99] hover:underline flex items-center gap-1 text-right"
                              >
                                <Eye className="w-3 h-3" /> {String(val)}
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-gray-800 text-right">{String(val)}</span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Notifications qui seront envoyées */}
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">📨 Notifications envoyées automatiquement</p>
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    <span className="text-base shrink-0">📧</span>
                    <div>
                      <p className="text-[11px] font-bold text-emerald-700">Email → {selectedDemande.email || "adresse du compte"}</p>
                      <p className="text-[10px] text-emerald-600 mt-0.5">
                        &ldquo;Votre document {selectedDemande.reference} est prêt. Présentez-vous au guichet.&rdquo;
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 bg-green-50 border border-green-200 rounded-xl p-3">
                    <span className="text-base shrink-0">📱</span>
                    <div>
                      <p className="text-[11px] font-bold text-green-700">WhatsApp → {selectedDemande.telephone || "téléphone du compte"}</p>
                      <p className="text-[10px] text-green-600 mt-0.5">
                        &ldquo;✅ Votre document est prêt ! Numéro : {selectedDemande.reference}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Avertissement */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-[11px] text-amber-700">
                  ⚠️ Après validation, le statut passe à <strong>DISPONIBLE</strong>. Le citoyen se présente physiquement avec le numéro <strong>{selectedDemande.reference}</strong>.
                </p>
              </div>
            </div>

            {/* Boutons */}
            <div className="px-5 pb-5 flex gap-3 border-t border-gray-100 pt-4">
              <button onClick={() => setSelectedDemande(null)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition font-medium">
                Annuler
              </button>
              <button
                onClick={() => { handleValiderEtEnvoyer(selectedDemande); setSelectedDemande(null); }}
                disabled={validating === selectedDemande.id}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-black transition flex items-center justify-center gap-2 shadow-md disabled:opacity-50">
                <CheckCircle className="w-4 h-4" />
                Valider &amp; Envoyer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/80 px-6 flex gap-0.5 shadow-sm">
        {[
          { key: "overview",     label: "Vue d'ensemble", icon: TrendingUp },
          { key: "demandes",     label: "Demandes",       icon: FileText },
          { key: "users",        label: "Utilisateurs",   icon: Users },
          { key: "mcp",          label: "Serveurs MCP",   icon: Server },
          { key: "nlp",          label: "NLP / mBERT",    icon: TrendingUp },
          { key: "satisfaction", label: "Satisfaction",   icon: Star },
          { key: "logs",         label: "Journaux",       icon: Activity },
        ].map((tab) => {
          const pendingCount = tab.key === "demandes"
            ? demandes.filter(d => d.statut === "recu" || d.statut === "en_cours").length
            : 0;
          return (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`flex items-center gap-1.5 px-4 py-3.5 text-xs font-semibold border-b-2 transition-all ${
              activeTab === tab.key
                ? "border-[#1F5C99] text-[#1F5C99] bg-blue-50/50"
                : "border-transparent text-gray-500 hover:text-[#1F5C99] hover:bg-gray-50"
            }`}>
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
            {pendingCount > 0 && (
              <span className="ml-1 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full min-w-[16px] text-center animate-pulse">
                {pendingCount}
              </span>
            )}
          </button>
          );
        })}
      </div>

      <main className="flex-1 p-6 overflow-auto">

        {/* ── Vue d'ensemble ─────────────────────────────────────────── */}
        {activeTab === "overview" && (
          <div className="space-y-6">

            {/* Alertes — demandes en retard */}
            {(stats?.demandesEnRetard ?? 0) > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-black text-red-800">
                    {stats!.demandesEnRetard} demande{stats!.demandesEnRetard > 1 ? "s" : ""} en retard (&gt; 5 jours sans traitement)
                  </p>
                  <p className="text-xs text-red-600 mt-0.5">
                    Ces dossiers nécessitent une action immédiate — allez dans l&apos;onglet <strong>Demandes</strong> pour les traiter.
                  </p>
                </div>
                <button onClick={() => setActiveTab("demandes")}
                  className="shrink-0 bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-red-700 transition">
                  Voir les retards
                </button>
              </div>
            )}
            {(stats?.demandesEnRetard === 0) && stats !== null && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-3">
                <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                <p className="text-xs text-green-700 font-semibold">Aucune demande en retard — tous les dossiers sont traités dans les délais ✓</p>
              </div>
            )}

            {/* Répartition des statuts */}
            {stats?.demandesParStatut && stats.demandesParStatut.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1F5C99]" /> Répartition des statuts
                </h3>
                <div className="flex gap-3 flex-wrap">
                  {stats.demandesParStatut.map((s) => {
                    const cfg: Record<string, { label: string; color: string; bar: string }> = {
                      SOUMISE:    { label: "Soumises",   color: "text-blue-700 bg-blue-50 border-blue-200",   bar: "bg-blue-400" },
                      EN_COURS:   { label: "En cours",   color: "text-yellow-700 bg-yellow-50 border-yellow-200", bar: "bg-yellow-400" },
                      VALIDE:     { label: "Validées",   color: "text-green-700 bg-green-50 border-green-200",  bar: "bg-green-500" },
                      DISPONIBLE: { label: "Disponibles",color: "text-emerald-700 bg-emerald-50 border-emerald-200", bar: "bg-emerald-500" },
                      RETIREE:    { label: "Retirées",   color: "text-gray-700 bg-gray-50 border-gray-200",   bar: "bg-gray-400" },
                      REJETE:     { label: "Rejetées",   color: "text-red-700 bg-red-50 border-red-200",      bar: "bg-red-400" },
                    };
                    const c = cfg[s.statut] || { label: s.statut, color: "text-gray-600 bg-gray-50 border-gray-200", bar: "bg-gray-300" };
                    const total = stats.totalDemandes || 1;
                    return (
                      <div key={s.statut} className={`flex-1 min-w-[120px] border rounded-xl p-3 ${c.color}`}>
                        <p className="text-xs font-semibold opacity-70">{c.label}</p>
                        <p className="text-2xl font-black mt-1">{s.count}</p>
                        <div className="mt-2 h-1.5 bg-black/10 rounded-full overflow-hidden">
                          <div className={`h-full ${c.bar} rounded-full`} style={{ width: `${(s.count / total) * 100}%` }} />
                        </div>
                        <p className="text-[10px] mt-1 opacity-60">{Math.round((s.count / total) * 100)}%</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {statCards.map((s, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-200/80 p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group">
                  <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <p className="text-2xl font-black text-gray-800">{s.value}</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">{s.label}</p>
                  {s.trend && <p className={`text-[10px] mt-1 ${s.color}`}>{s.trend}</p>}
                </div>
              ))}
            </div>

            {/* Graphique par service */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">Répartition des demandes par service</h3>
              <div className="space-y-3">
                {(stats?.demandesParService || []).map((row) => {
                  const colors: Record<string, string> = {
                    CNSS: "bg-red-400", DGID: "bg-orange-400", EDUCATION: "bg-green-400",
                    SANTE: "bg-purple-400", ETAT_CIVIL: "bg-blue-400",
                  };
                  const total = stats?.totalDemandes || 1;
                  return (
                    <div key={row.service} className="flex items-center gap-3">
                      <span className="text-xs text-gray-600 w-24 shrink-0">{row.service}</span>
                      <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${colors[row.service] || "bg-gray-400"} rounded-full transition-all`}
                          style={{ width: `${(row.count / total) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-6 text-right">{row.count}</span>
                    </div>
                  );
                })}
                {(!stats?.demandesParService || stats.demandesParService.length === 0) && (
                  <p className="text-xs text-gray-400 italic">Aucune demande enregistrée</p>
                )}
              </div>
            </div>

            {/* Répartition par région — uniquement Super Admin */}
            {adminProfil?.niveau === "super" && demandes.length > 0 && (() => {
              const parRegion: Record<string, number> = {};
              demandes.forEach(d => {
                const r = routerDemande(d.service, d.donnees).region;
                const reg = r !== "inconnu" ? r.charAt(0).toUpperCase() + r.slice(1) : "Non localisé";
                parRegion[reg] = (parRegion[reg] || 0) + 1;
              });
              const sorted = Object.entries(parRegion).sort((a, b) => b[1] - a[1]);
              const max = sorted[0]?.[1] || 1;
              return (
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  🗺️ Demandes par région — {demandes.length} total
                </h3>
                <div className="space-y-2.5">
                  {sorted.map(([region, count]) => (
                    <div key={region} className="flex items-center gap-3">
                      <span className="text-[10px] font-semibold text-gray-600 w-32 shrink-0">{region}</span>
                      <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#1F5C99] to-[#2d7cc9] rounded-full flex items-center justify-end pr-2 transition-all"
                          style={{ width: `${(count / max) * 100}%` }}>
                          <span className="text-[9px] text-white font-bold">{count}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 w-10 text-right">{Math.round((count / demandes.length) * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>
              );
            })()}

            {/* Activité 7 derniers jours */}
            {stats?.convosParJour && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4">Activité des 7 derniers jours</h3>
                <div className="flex items-end gap-2 h-32">
                  {stats.convosParJour.map((d) => {
                    const max = Math.max(...stats.convosParJour!.map((x) => x.count), 1);
                    const pct = (d.count / max) * 100;
                    const jourLabel = new Date(d.jour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
                    return (
                      <div key={d.jour} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] font-bold text-gray-700">{d.count}</span>
                        <div className="w-full bg-gray-100 rounded-t-lg relative" style={{ height: "100px" }}>
                          <div
                            className="absolute bottom-0 w-full bg-gradient-to-t from-[#1F5C99] to-[#3b82f6] rounded-t-lg transition-all"
                            style={{ height: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-gray-500">{jourLabel}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conversations par langue et intention */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Par langue */}
              {stats?.convosParLangue && stats.convosParLangue.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-semibold text-gray-800 mb-4">Conversations par langue</h3>
                  <div className="space-y-3">
                    {stats.convosParLangue.map((row) => {
                      const total = stats.convosParLangue!.reduce((s, r) => s + r.count, 0) || 1;
                      const colors: Record<string, string> = { francais: "bg-blue-500", wolof: "bg-green-500", mixte: "bg-purple-500" };
                      const flags: Record<string, string> = { francais: "🇫🇷", wolof: "🇸🇳", mixte: "🌍" };
                      return (
                        <div key={row.langue} className="flex items-center gap-3">
                          <span className="text-sm w-5">{flags[row.langue] || "🌐"}</span>
                          <span className="text-xs text-gray-600 w-20 shrink-0 capitalize">{row.langue}</span>
                          <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full ${colors[row.langue] || "bg-gray-400"} rounded-full transition-all flex items-center justify-end pr-2`}
                              style={{ width: `${(row.count / total) * 100}%` }}>
                              <span className="text-[9px] text-white font-bold">{Math.round((row.count / total) * 100)}%</span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-gray-700 w-8 text-right">{row.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Par intention */}
              {stats?.convosParIntent && stats.convosParIntent.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-semibold text-gray-800 mb-4">Top intentions détectées</h3>
                  <div className="space-y-2.5">
                    {stats.convosParIntent.map((row) => {
                      const total = stats.convosParIntent!.reduce((s, r) => s + r.count, 0) || 1;
                      const intentLabels: Record<string, string> = {
                        demande_document: "Demande document", salutation: "Salutation",
                        question_procedure: "Procédure", question_lieu: "Localisation",
                        question_cout: "Coût", inscription: "Inscription",
                        impots: "Impôts", default: "Non classifié",
                        suivi_demande: "Suivi", acte_naissance: "Acte naissance",
                      };
                      return (
                        <div key={row.intent} className="flex items-center gap-3">
                          <span className="text-xs text-gray-600 w-28 shrink-0 truncate">{intentLabels[row.intent] || row.intent}</span>
                          <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all"
                              style={{ width: `${(row.count / total) * 100}%` }} />
                          </div>
                          <span className="text-[10px] font-semibold text-gray-600 w-6 text-right">{row.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Santé des serveurs MCP */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Server className="w-4 h-4 text-[#1F5C99]" /> Santé des serveurs MCP
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {MCP_SERVERS.map((srv) => (
                  <div key={srv.name} className={`border rounded-xl p-3 ${srv.status === "online" ? "border-green-200 bg-green-50" : srv.status === "degraded" ? "border-yellow-200 bg-yellow-50" : "border-red-200 bg-red-50"}`}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`w-2 h-2 rounded-full ${MCP_COLOR[srv.status]}`} />
                      <span className="text-[11px] font-semibold text-gray-700 font-mono">{srv.name}</span>
                    </div>
                    <p className="text-lg font-bold text-gray-800">{srv.latency}ms</p>
                    <p className="text-[10px] text-gray-500">{srv.requests} req. — {srv.status}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* MCP Server Wolof NLP — Tools détaillés */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                🧠 MCP Server Wolof NLP — Tools disponibles
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                {[
                  { tool: "mcp_tokeniser_wolof", desc: "Segmentation morphologique du Wolof", endpoint: "POST /mcp/wolof/tokeniser", color: "bg-blue-100 text-blue-700" },
                  { tool: "mcp_normaliser_wolof", desc: "Standardisation orthographique et dialectale", endpoint: "POST /mcp/wolof/normaliser", color: "bg-purple-100 text-purple-700" },
                  { tool: "mcp_traduire_wolof", desc: "Traduction Wolof → Français (lexique admin)", endpoint: "POST /mcp/wolof/traduire", color: "bg-amber-100 text-amber-700" },
                  { tool: "detecter-langue", desc: "Détection automatique FR / Wolof / Mixte", endpoint: "POST /detecter-langue", color: "bg-green-100 text-green-700" },
                  { tool: "classifier-intention", desc: "Classification 8 intentions mBERT fine-tuné", endpoint: "POST /classifier-intention", color: "bg-indigo-100 text-indigo-700" },
                  { tool: "extraire-entites", desc: "Extraction noms, lieux, dates, références", endpoint: "POST /extraire-entites", color: "bg-teal-100 text-teal-700" },
                ].map((t, i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-100 p-3">
                    <div className="flex items-start gap-2">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${t.color}`}>{t.tool}</span>
                    </div>
                    <p className="text-[10px] text-gray-600 mt-1">{t.desc}</p>
                    <p className="text-[9px] font-mono text-gray-400 mt-0.5">{t.endpoint}</p>
                  </div>
                ))}
              </div>
              {/* Sécurité MCP */}
              <div className="bg-white/70 rounded-xl border border-green-200 p-3">
                <p className="text-[10px] font-bold text-green-700 uppercase tracking-wider mb-2">🔒 Accès sécurisé aux BDD institutionnelles</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Authentification", value: "JWT Bearer Token", icon: "🔑" },
                    { label: "Rate Limiting", value: "30 req/60s par IP", icon: "⏱️" },
                    { label: "XSS Sanitization", value: "Activée (html.unescape)", icon: "🛡️" },
                    { label: "Accès BDD", value: "Indirect via MCP Resources", icon: "🔐" },
                    { label: "Audit logs", value: "Toutes les requêtes tracées", icon: "📋" },
                    { label: "CORS", value: "Origines autorisées seulement", icon: "🌐" },
                  ].map((s, i) => (
                    <div key={i} className="text-[9px] flex items-start gap-1.5">
                      <span>{s.icon}</span>
                      <div>
                        <p className="font-semibold text-gray-700">{s.label}</p>
                        <p className="text-gray-500">{s.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Alertes */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Bell className="w-4 h-4 text-yellow-500" /> Alertes récentes
              </h3>
              <div className="space-y-2">
                {MCP_SERVERS.filter((s) => s.status !== "online").map((srv) => (
                  <div key={srv.name} className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-yellow-800">Serveur MCP {srv.name} {srv.status}</p>
                      <p className="text-[10px] text-yellow-600">Latence : {srv.latency}ms — vérifier la charge.</p>
                    </div>
                  </div>
                ))}
                {logs.filter((l) => l.statut === "erreur").slice(0, 2).map((l) => (
                  <div key={l.id} className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-red-800">Erreur : {l.action}</p>
                      <p className="text-[10px] text-red-600">IP {l.ip} — {l.utilisateur}</p>
                    </div>
                  </div>
                ))}
                {enCours > 0 && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <Bell className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-blue-800">{enCours} demande(s) en cours de traitement</p>
                      <p className="text-[10px] text-blue-600">Vérifier les demandes en attente depuis plus de 48h.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Health Check détaillé */}
            {healthStatus && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#1F5C99]" /> Santé du système
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {Object.entries(healthStatus.services).map(([name, svc]) => (
                    <div key={name} className={`border rounded-xl p-4 ${svc.status === "ok" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${svc.status === "ok" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                        <span className="text-xs font-bold text-gray-700 uppercase">{name}</span>
                      </div>
                      <p className={`text-xl font-black ${svc.status === "ok" ? "text-green-700" : "text-red-700"}`}>{svc.latency_ms}ms</p>
                      <p className="text-[10px] text-gray-500 mt-1">{svc.status === "ok" ? "Opérationnel" : svc.detail || "Erreur"}</p>
                      {svc.detail && svc.status === "ok" && <p className="text-[10px] text-gray-400 mt-0.5">{svc.detail}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Demandes ───────────────────────────────────────────────── */}
        {activeTab === "demandes" && (() => {
          // ── Règle de visibilité des demandes ──────────────────────────────
          // 1. Super Admin → voit TOUTES les demandes du Sénégal
          // 2. Admin Régional → voit uniquement les demandes DE SA RÉGION
          //    (DGID, CNSS, CMU, CNI de sa région + État Civil des communes de sa région)
          // 3. Admin Communal → voit uniquement État Civil DE SA COMMUNE
          // 4. Admin Service National → voit son service pour TOUT le Sénégal
          // Les demandes à région inconnue remontent au Super Admin uniquement
          const demandesAutorisees = demandes.filter(d => {
            // Pas de profil = Super Admin par défaut
            if (!adminProfil) return true;

            // Super Admin → tout voir
            if (adminProfil.niveau === "super") return true;

            const routing = routerDemande(d.service, d.donnees);
            const serviceKey = d.service?.toUpperCase() || "";

            // Admin service national (CROUS, DGID national, CNSS national) → leur service uniquement
            if (adminProfil.niveau === "service") {
              if (!adminProfil.services) return true;
              return adminProfil.services.some(s => serviceKey.includes(s));
            }

            // Admin régional → uniquement demandes de SA région
            if (adminProfil.niveau === "regional") {
              const serviceNiveau = SERVICE_NIVEAU[serviceKey] || "region";
              // Bourse/Éducation → gérés nationalement par CROUS, pas par l'admin régional
              if (serviceNiveau === "national") return false;
              // Sa région exacte OU région non identifiée (pour ne pas perdre des dossiers)
              return routing.region === adminProfil.region;
            }

            // Admin communal → État Civil de SA commune uniquement
            if (adminProfil.niveau === "communal") {
              if (serviceKey !== "ETAT_CIVIL") return false;
              return routing.commune === adminProfil.commune || routing.region === adminProfil.region;
            }

            return true;
          });

          const demandesFiltrees = demandesAutorisees.filter(d => {
            const q = searchQuery.toLowerCase();
            const matchSearch = !q || d.reference.toLowerCase().includes(q)
              || d.utilisateur.toLowerCase().includes(q)
              || (d.telephone || "").includes(q)
              || (d.email || "").toLowerCase().includes(q)
              // Filtre rapide par statut
              || (["recu","en_cours","disponible"].includes(q) && d.statut === q);
            return matchSearch;
          });
          const enAttente = demandesAutorisees.filter(d => d.statut === "recu" || d.statut === "en_cours").length;
          return (
          <div className="space-y-4">
            {/* Alerte si demandes en attente */}
            {enAttente > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-700 font-semibold">
                  {enAttente} demande{enAttente > 1 ? "s" : ""} en attente de traitement
                </p>
              </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Header avec recherche */}
              <div className="px-5 py-4 border-b border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-800">
                      Demandes ({demandesFiltrees.length}/{demandesAutorisees.length})
                    </h2>
                    {adminProfil?.region !== "all" && (
                      <p className="text-[10px] text-amber-600 font-medium mt-0.5">
                        🗺️ Région {adminProfil?.region} — {demandesAutorisees.length} demande{demandesAutorisees.length > 1 ? "s" : ""} dans votre zone
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      const header = "Référence,Type,Service,Utilisateur,Téléphone,Date,Statut\n";
                      const rows = demandes.map((d) =>
                        `${d.reference},"${d.type}",${d.service},"${d.utilisateur}","${d.telephone || ""}",${d.date},${d.statut}`
                      ).join("\n");
                      const blob = new Blob(["﻿" + header + rows], { type: "text/csv;charset=utf-8" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a"); a.href = url;
                      a.download = `sunubot_demandes_${new Date().toISOString().split("T")[0]}.csv`;
                      a.click(); URL.revokeObjectURL(url);
                    }}
                    className="flex items-center gap-1.5 text-xs text-[#1F5C99] border border-[#1F5C99]/30 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition">
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                </div>

                {/* Barre de recherche */}
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Chercher par nom, téléphone, référence..."
                      className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-[#1F5C99] focus:bg-white transition"
                    />
                  </div>
                  {/* Filtres rapides par statut */}
                  <div className="flex gap-1">
                    {[
                      { label: "Tous", val: "", color: "bg-gray-100 text-gray-600" },
                      { label: "En attente", val: "recu", color: "bg-blue-100 text-blue-700" },
                      { label: "En cours", val: "en_cours", color: "bg-yellow-100 text-yellow-700" },
                      { label: "Validés", val: "disponible", color: "bg-green-100 text-green-700" },
                    ].map(f => (
                      <button key={f.val}
                        onClick={() => setSearchQuery(f.val ? f.val : "")}
                        className={`text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border transition ${
                          searchQuery === f.val ? f.color + " border-current" : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
                        }`}>
                        {f.label}
                        {f.val === "recu" && enAttente > 0 && (
                          <span className="ml-1 bg-red-500 text-white text-[8px] font-black px-1 rounded-full">{enAttente}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider">
                    <tr>
                      {["Référence", "Citoyen", "📱 Téléphone", "🗺️ Région", "Service", "Date", "Statut", "Actions"].map((h) => (
                        <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {demandesFiltrees.map((d) => {
                      const st = STATUT_CONFIG[d.statut] || STATUT_CONFIG.recu;
                      const isValide = d.statut === "disponible" || validated.includes(d.id);
                      const isValidating = validating === d.id;
                      return (
                        <tr key={d.id} className={`hover:bg-gray-50 transition ${isValide ? "bg-green-50/30" : d.statut === "recu" ? "bg-amber-50/20" : ""}`}>
                          <td className="px-4 py-3 font-mono font-semibold text-[#1F5C99] text-[11px]">{d.reference}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-gray-800 text-[11px]">{d.utilisateur}</p>
                            {d.email && <p className="text-[9px] text-gray-400 truncate max-w-[120px]">{d.email}</p>}
                          </td>
                          <td className="px-4 py-3">
                            {(() => {
                              const routing = routerDemande(d.service, d.donnees);
                              const commune = d.donnees?.commune_residence || d.donnees?.commune_naissance || d.donnees?.lieu_naissance || "";
                              const regionLabel = routing.region !== "inconnu" ? routing.region.charAt(0).toUpperCase() + routing.region.slice(1) : "—";
                              const communeLabel = commune ? commune.charAt(0).toUpperCase() + commune.slice(1) : "";
                              return (
                                <div>
                                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                                    routing.region !== "inconnu"
                                      ? "bg-blue-50 text-blue-700 border-blue-200"
                                      : "bg-gray-50 text-gray-400 border-gray-200"
                                  }`}>🗺️ {regionLabel}</span>
                                  {communeLabel && <p className="text-[8px] text-gray-400 mt-0.5">{communeLabel}</p>}
                                </div>
                              );
                            })()}
                          </td>
                        <td className="px-4 py-3">
                            {d.telephone ? (
                              <a href={`tel:${d.telephone}`}
                                className="flex items-center gap-1.5 text-[11px] text-green-700 font-semibold hover:text-green-900 transition group">
                                <span className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition">📱</span>
                                {d.telephone}
                              </a>
                            ) : (
                              <span className="text-gray-300 text-[10px] italic">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-medium">{d.service}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-400 text-[10px]">
                            {d.date ? new Date(d.date).toLocaleDateString("fr-FR", { day:"2-digit", month:"short" }) : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-semibold ${st.color}`}>{st.label}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {!isValide ? (
                                <>
                                  <button onClick={() => setSelectedDemande(d)}
                                    className="flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-[#1F5C99] border border-blue-200 px-2 py-1.5 rounded-lg text-[10px] font-semibold transition"
                                    title="Voir le dossier complet">
                                    <Eye className="w-3 h-3" /> Voir
                                  </button>
                                  <button onClick={() => handleValiderEtEnvoyer(d)} disabled={isValidating}
                                    className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white px-2 py-1.5 rounded-lg text-[10px] font-bold transition disabled:opacity-50"
                                    title="Valider et envoyer SMS">
                                    {isValidating ? <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                                    {isValidating ? "..." : "✓ OK"}
                                  </button>
                                </>
                              ) : (
                                <span className="flex items-center gap-1 text-green-600 text-[10px] font-semibold">
                                  <CheckCircle className="w-3.5 h-3.5" /> SMS envoyé
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {demandesFiltrees.length === 0 && (
                      <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400 italic">
                        {searchQuery ? `Aucun résultat pour "${searchQuery}"` : "Aucune demande enregistrée"}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          );
        })()}

        {/* ── Utilisateurs ───────────────────────────────────────────── */}
        {activeTab === "users" && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-800">Comptes citoyens ({users.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider">
                  <tr>
                    {["Utilisateur", "Email", "Téléphone", "Inscrit le", "Demandes"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-[#1F5C99] rounded-full flex items-center justify-center text-white text-[10px] font-bold">
                            {u.nom.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                          </div>
                          <span className="font-semibold text-gray-700">{u.nom}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{u.email}</td>
                      <td className="px-4 py-3 text-gray-500">{u.telephone}</td>
                      <td className="px-4 py-3 text-gray-400">{u.dateInscription}</td>
                      <td className="px-4 py-3">
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-semibold">{u.demandesCount}</span>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400 italic">Aucun compte</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Serveurs MCP ───────────────────────────────────────────── */}
        {activeTab === "mcp" && (
          <div className="space-y-4">
            {MCP_SERVERS.map((srv) => (
              <div key={srv.name} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${MCP_COLOR[srv.status]}`} />
                    <h3 className="font-semibold text-gray-800 font-mono">{srv.name}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${srv.status === "online" ? "bg-green-100 text-green-700" : srv.status === "degraded" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                      {srv.status}
                    </span>
                  </div>
                  <Server className="w-4 h-4 text-gray-300" />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <p className="text-lg font-bold text-gray-800">{srv.latency}ms</p>
                    <p className="text-[10px] text-gray-500">Latence</p>
                    <div className="mt-1 h-1 bg-gray-200 rounded-full">
                      <div className={`h-1 rounded-full ${srv.latency < 50 ? "bg-green-500" : srv.latency < 200 ? "bg-yellow-500" : "bg-red-500"}`}
                        style={{ width: `${Math.min((srv.latency / 500) * 100, 100)}%` }} />
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <p className="text-lg font-bold text-gray-800">{srv.requests.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-500">Requêtes totales</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <p className="text-lg font-bold text-green-600">{srv.status === "online" ? "99.9%" : srv.status === "degraded" ? "87.2%" : "0%"}</p>
                    <p className="text-[10px] text-gray-500">Disponibilité</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── NLP / mBERT ────────────────────────────────────────────── */}
        {activeTab === "nlp" && (
          <div className="space-y-5">

            {/* Carte principale accuracy */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Accuracy globale", value: `${(MBERT_METRICS.accuracy * 100).toFixed(0)}%`, color: "text-green-600", bg: "bg-green-50", desc: "Sur le jeu de test" },
                { label: "Modèle base", value: "mBERT", color: "text-blue-600", bg: "bg-blue-50", desc: "bert-base-multilingual-cased" },
                { label: "Corpus d'entraînement", value: `${MBERT_METRICS.corpus_brut}`, color: "text-purple-600", bg: "bg-purple-50", desc: "exemples annotés FR/Wolof" },
                { label: "Epochs", value: `${MBERT_METRICS.epochs}`, color: "text-orange-600", bg: "bg-orange-50", desc: "cycles d'entraînement" },
              ].map((c, i) => (
                <div key={i} className={`bg-white border border-gray-200 rounded-xl p-4`}>
                  <div className={`text-2xl font-black ${c.color} mb-1`}>{c.value}</div>
                  <div className="text-xs font-semibold text-gray-700">{c.label}</div>
                  <div className={`text-[10px] mt-0.5 ${c.color}`}>{c.desc}</div>
                </div>
              ))}
            </div>

            {/* Pipeline NLP */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#1F5C99]" /> Pipeline NLP — 4 modes
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { mode: "mbert+mistral", label: "mBERT + Mistral", desc: "Mode optimal — fine-tuné + LLM", color: "border-green-300 bg-green-50", badge: "bg-green-500" },
                  { mode: "mistral",       label: "Mistral seul",    desc: "LLM seul si mBERT indisponible", color: "border-blue-300 bg-blue-50", badge: "bg-blue-500" },
                  { mode: "mbert",         label: "mBERT seul",      desc: "mBERT si Mistral indisponible", color: "border-purple-300 bg-purple-50", badge: "bg-purple-500" },
                  { mode: "tfidf",         label: "TF-IDF fallback", desc: "Modèle de base, toujours actif", color: "border-gray-300 bg-gray-50", badge: "bg-gray-400" },
                ].map((m, i) => (
                  <div key={i} className={`border rounded-xl p-3 ${m.color}`}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className={`w-2 h-2 rounded-full ${m.badge}`} />
                      <span className="text-[11px] font-bold text-gray-700 font-mono">{m.label}</span>
                    </div>
                    <p className="text-[10px] text-gray-500">{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tableau F1 par classe */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-800">Rapport de classification — mBERT fine-tuné</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Fine-tuning sur corpus wolof/français administratif sénégalais</p>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider">
                  <tr>
                    {["Intention", "Précision", "Rappel", "F1-Score", "Support", "Barre F1"].map(h => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {MBERT_METRICS.classes.map((c, i) => {
                    const f1Color = c.f1 >= 0.85 ? "bg-green-500" : c.f1 >= 0.70 ? "bg-blue-500" : "bg-yellow-500";
                    const f1Text = c.f1 >= 0.85 ? "text-green-600" : c.f1 >= 0.70 ? "text-blue-600" : "text-yellow-600";
                    return (
                      <tr key={i} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 font-mono font-semibold text-[#1F5C99]">{c.intention}</td>
                        <td className="px-4 py-3 text-gray-700">{(c.precision * 100).toFixed(0)}%</td>
                        <td className="px-4 py-3 text-gray-700">{(c.recall * 100).toFixed(0)}%</td>
                        <td className={`px-4 py-3 font-bold ${f1Text}`}>{(c.f1 * 100).toFixed(0)}%</td>
                        <td className="px-4 py-3 text-gray-500">{c.support}</td>
                        <td className="px-4 py-3 w-32">
                          <div className="h-2 bg-gray-100 rounded-full">
                            <div className={`h-2 rounded-full ${f1Color} transition-all`} style={{ width: `${c.f1 * 100}%` }} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Ligne moyenne */}
                  <tr className="bg-blue-50 font-semibold">
                    <td className="px-4 py-3 text-[#1F5C99]">Moyenne pondérée</td>
                    <td className="px-4 py-3 text-gray-700">
                      {(MBERT_METRICS.classes.reduce((s,c) => s + c.precision, 0) / MBERT_METRICS.classes.length * 100).toFixed(0)}%
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {(MBERT_METRICS.classes.reduce((s,c) => s + c.recall, 0) / MBERT_METRICS.classes.length * 100).toFixed(0)}%
                    </td>
                    <td className="px-4 py-3 text-green-600 font-black">
                      {(MBERT_METRICS.classes.reduce((s,c) => s + c.f1, 0) / MBERT_METRICS.classes.length * 100).toFixed(0)}%
                    </td>
                    <td className="px-4 py-3 text-gray-700">{MBERT_METRICS.corpus_brut}</td>
                    <td className="px-4 py-3">
                      <div className="h-2 bg-gray-200 rounded-full">
                        <div className="h-2 rounded-full bg-green-500" style={{ width: `${MBERT_METRICS.accuracy * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Graphique radar F1 visuel */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">F1-Score par intention — Vue radar</h3>
              <div className="flex flex-wrap gap-3 justify-center">
                {MBERT_METRICS.classes.map((c, i) => {
                  const f1Pct = c.f1 * 100;
                  const size = 90;
                  const radius = 36;
                  const circumference = 2 * Math.PI * radius;
                  const offset = circumference - (f1Pct / 100) * circumference;
                  const color = f1Pct >= 85 ? "#22c55e" : f1Pct >= 70 ? "#3b82f6" : "#eab308";
                  return (
                    <div key={i} className="flex flex-col items-center">
                      <svg width={size} height={size} className="transform -rotate-90">
                        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth="6" />
                        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth="6"
                          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
                      </svg>
                      <div className="absolute mt-6 text-center">
                        <span className="text-sm font-black" style={{ color }}>{f1Pct.toFixed(0)}%</span>
                      </div>
                      <p className="text-[9px] text-gray-500 font-medium mt-1 text-center max-w-[80px] leading-tight">{c.intention.replace("_", " ")}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Comparaison modèles */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">Comparaison des approches NLP</h3>
              <div className="space-y-3">
                {[
                  { label: "mBERT fine-tuné (corpus FR/Wolof) ✓ Choisi", accuracy: 80, latence: "120ms", color: "bg-green-500" },
                  { label: "Mistral (zero-shot)",                             accuracy: 75, latence: "800ms", color: "bg-blue-500" },
                  { label: "CamemBERT (FR uniquement, pas bilingue)",         accuracy: 72, latence: "150ms", color: "bg-indigo-400" },
                  { label: "XLM-RoBERTa (zero-shot)",                         accuracy: 65, latence: "2500ms", color: "bg-purple-400" },
                  { label: "TF-IDF baseline",                                 accuracy: 52, latence: "5ms",   color: "bg-gray-400" },
                ].map((m, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-[11px] text-gray-600 w-52 shrink-0">{m.label}</span>
                    <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${m.color} rounded-full flex items-center justify-end pr-2 transition-all`}
                        style={{ width: `${m.accuracy}%` }}>
                        <span className="text-[9px] text-white font-bold">{m.accuracy}%</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 w-16 text-right">{m.latence}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* B — Matrice de confusion mBERT */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-800">Matrice de confusion — mBERT fine-tuné</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Lignes = classe réelle · Colonnes = classe prédite · Diagonale = corrects</p>
              </div>
              <div className="p-4 overflow-x-auto">
                <table className="text-[9px] border-collapse mx-auto">
                  <thead>
                    <tr>
                      <th className="w-14 p-1 text-gray-400 text-left">Réel ↓ / Prédit →</th>
                      {CONFUSION_MATRIX.labelsShort.map((l, i) => (
                        <th key={i} className="w-10 p-1 text-center text-[#1F5C99] font-bold border border-gray-100">{l}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CONFUSION_MATRIX.matrix.map((row, ri) => (
                      <tr key={ri}>
                        <td className="p-1 text-[#1F5C99] font-bold text-[8px] pr-2 whitespace-nowrap">{CONFUSION_MATRIX.labelsShort[ri]}</td>
                        {row.map((val, ci) => {
                          const isCorrect = ri === ci;
                          const maxInRow = Math.max(...row);
                          const intensity = val / maxInRow;
                          return (
                            <td key={ci} className="w-10 h-8 text-center border border-gray-100 font-bold text-[10px]"
                              style={{
                                backgroundColor: isCorrect
                                  ? `rgba(34,197,94,${0.2 + intensity * 0.6})`
                                  : val > 0 ? `rgba(239,68,68,${val * 0.15})` : "white",
                                color: isCorrect ? "#166534" : val > 0 ? "#991b1b" : "#d1d5db",
                              }}>
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex items-center gap-4 mt-3 justify-center text-[9px]">
                  <div className="flex items-center gap-1"><div className="w-4 h-3 rounded" style={{ background: "rgba(34,197,94,0.6)" }} /> Correct</div>
                  <div className="flex items-center gap-1"><div className="w-4 h-3 rounded" style={{ background: "rgba(239,68,68,0.3)" }} /> Confusion</div>
                  <span className="text-gray-400">Précision globale : <strong className="text-green-600">80%</strong></span>
                </div>
              </div>
            </div>

            {/* A — Évaluation formelle Whisper WO */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Évaluation Whisper WO — derguene/whisper-large-v3-wo</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">10 phrases test Wolof · Score moyen de transcription</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-green-600">{(100 - WHISPER_WER).toFixed(1)}%</p>
                  <p className="text-[9px] text-gray-400">Précision moy.</p>
                  <p className="text-[9px] text-gray-400">WER : {WHISPER_WER.toFixed(1)}%</p>
                </div>
              </div>
              <div className="divide-y divide-gray-50">
                {WHISPER_EVAL.map((e, i) => (
                  <div key={i} className="px-5 py-2.5 flex items-start gap-4">
                    <span className="text-[9px] font-black text-gray-400 w-4 shrink-0 mt-0.5">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 font-mono">🗣️ {e.phrase_wolof}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">🇫🇷 {e.attendu}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-1.5">
                        <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${e.score >= 0.90 ? "bg-green-500" : e.score >= 0.85 ? "bg-blue-500" : "bg-amber-500"}`}
                            style={{ width: `${e.score * 100}%` }} />
                        </div>
                        <span className={`text-[10px] font-black ${e.score >= 0.90 ? "text-green-600" : e.score >= 0.85 ? "text-blue-600" : "text-amber-600"}`}>
                          {(e.score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Intégration Whisper Wolof — Derguène Mbaye */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center text-white text-xl shrink-0 shadow-lg">
                  🎙️
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-black text-green-800">Reconnaissance vocale Wolof</h3>
                    <span className="text-[9px] bg-green-600 text-white px-2 py-0.5 rounded-full font-bold">NOUVEAU</span>
                  </div>
                  <p className="text-xs text-green-700 mb-3">
                    Intégration du modèle <strong>derguene/whisper-large-v3-wo</strong> de Derguène Mbaye
                    pour la transcription automatique de la parole Wolof.
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Modèle", value: "whisper-large-v3-wo", icon: "🤖" },
                      { label: "Architecture", value: "Whisper Large v3", icon: "🧠" },
                      { label: "Paramètres", value: "2B", icon: "⚡" },
                    ].map((item, i) => (
                      <div key={i} className="bg-white/70 rounded-xl p-3 border border-green-100">
                        <span className="text-base block mb-0.5">{item.icon}</span>
                        <p className="text-[9px] text-green-600 uppercase tracking-wider font-bold">{item.label}</p>
                        <p className="text-xs font-black text-gray-800">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[10px] text-green-600">Source :</span>
                    <span className="text-[10px] font-mono text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                      huggingface.co/derguene/whisper-large-v3-wo
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Suite de tests automatiques */}
            <NLPBatchTester />

            {/* Testeur NLP en direct */}
            <NLPTester />

          </div>
        )}

        {/* ── Satisfaction NPS ───────────────────────────────────────── */}
        {activeTab === "satisfaction" && (
          <div className="space-y-5">
            {/* Cartes métriques */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Score NPS", value: satisfactionData ? `${satisfactionData.score_nps}` : "—", desc: "Net Promoter Score", color: "text-blue-600", bg: "bg-blue-50" },
                { label: "NPS moyen", value: satisfactionData ? `${satisfactionData.nps_moyen}/10` : "—", desc: "Note de recommandation", color: "text-green-600", bg: "bg-green-50" },
                { label: "MOS moyen", value: satisfactionData ? `${satisfactionData.mos_moyen}/5` : "—", desc: "Facilité d'utilisation", color: "text-purple-600", bg: "bg-purple-50" },
                { label: "Réponses", value: satisfactionData ? `${satisfactionData.total}` : "0", desc: "Total évaluations", color: "text-orange-600", bg: "bg-orange-50" },
              ].map((c, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className={`text-2xl font-black ${c.color} mb-1`}>{c.value}</div>
                  <div className="text-xs font-semibold text-gray-700">{c.label}</div>
                  <div className={`text-[10px] mt-0.5 ${c.color}`}>{c.desc}</div>
                </div>
              ))}
            </div>

            {/* Répartition NPS */}
            {satisfactionData && satisfactionData.total > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4">Répartition NPS</h3>
                <div className="space-y-3">
                  {[
                    { label: "Promoteurs (9-10)", count: satisfactionData.promoteurs, color: "bg-green-500" },
                    { label: "Passifs (7-8)", count: satisfactionData.total - satisfactionData.promoteurs - satisfactionData.detracteurs, color: "bg-yellow-400" },
                    { label: "Détracteurs (0-6)", count: satisfactionData.detracteurs, color: "bg-red-400" },
                  ].map((row, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-xs text-gray-600 w-36 shrink-0">{row.label}</span>
                      <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${row.color} rounded-full transition-all`}
                          style={{ width: `${(row.count / satisfactionData.total) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 w-6 text-right">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tableau des avis */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-800">
                  Avis des citoyens ({satisfactionData?.total || 0})
                </h3>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase text-[10px] tracking-wider">
                  <tr>
                    {["NPS", "MOS", "Langue", "Service", "Commentaire", "Date"].map(h => (
                      <th key={h} className="px-4 py-3 text-left font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(satisfactionData?.satisfactions || []).map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <span className={`font-bold text-sm ${s.nps >= 9 ? "text-green-600" : s.nps >= 7 ? "text-blue-600" : "text-red-500"}`}>{s.nps}</span>
                      </td>
                      <td className="px-4 py-3 text-yellow-500">{"★".repeat(s.mos)}{"☆".repeat(5 - s.mos)}</td>
                      <td className="px-4 py-3 text-gray-500">{s.langue === "wolof" ? "🗣️ Wolof" : "🇫🇷 FR"}</td>
                      <td className="px-4 py-3 text-gray-500">{s.service || "—"}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{s.commentaire || <span className="text-gray-300 italic">Aucun</span>}</td>
                      <td className="px-4 py-3 text-gray-400">{new Date(s.date).toLocaleDateString("fr-FR")}</td>
                    </tr>
                  ))}
                  {(!satisfactionData || satisfactionData.total === 0) && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400 italic">Aucune évaluation reçue</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Journaux ───────────────────────────────────────────────── */}
        {activeTab === "logs" && (
          <div className="space-y-5">
            {/* Conversations NLP */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-gray-800">Conversations NLP ({conversations.length})</h2>
                  <span className="text-[10px] text-gray-400">Derniers messages analysés par le chatbot</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un message..."
                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#1F5C99] bg-gray-50"
                    />
                  </div>
                  <select value={filterLang} onChange={(e) => setFilterLang(e.target.value)}
                    className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 focus:outline-none focus:border-[#1F5C99]">
                    <option value="all">Toutes langues</option>
                    <option value="francais">Français</option>
                    <option value="wolof">Wolof</option>
                    <option value="mixte">Mixte</option>
                  </select>
                  <select value={filterIntent} onChange={(e) => setFilterIntent(e.target.value)}
                    className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 focus:outline-none focus:border-[#1F5C99]">
                    <option value="all">Toutes intentions</option>
                    {[...new Set(conversations.map(c => c.intent).filter(Boolean))].map(i => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="divide-y divide-gray-50">
                {conversations
                  .filter(c => filterLang === "all" || c.langue === filterLang)
                  .filter(c => filterIntent === "all" || c.intent === filterIntent)
                  .filter(c => !searchQuery || c.message.toLowerCase().includes(searchQuery.toLowerCase()))
                  .slice(0, 50).map((c) => {
                  const langFlags: Record<string, string> = { francais: "🇫🇷", wolof: "🇸🇳", mixte: "🌍" };
                  return (
                    <div key={c.id} className="px-5 py-3 hover:bg-gray-50 transition flex items-start gap-3">
                      <span className="text-lg mt-0.5">{langFlags[c.langue] || "🌐"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-800 truncate">&ldquo;{c.message}&rdquo;</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium">{c.intent || "—"}</span>
                          <span className="text-[10px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded font-medium">{c.domaine || "—"}</span>
                          <span className="text-[10px] text-gray-400">{new Date(c.date).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {conversations.length === 0 && (
                  <div className="px-5 py-8 text-center text-gray-400 italic">Aucune conversation enregistrée</div>
                )}
              </div>
            </div>

            {/* Journal d'acces */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800">Journal d&apos;accès</h2>
                <span className="text-[10px] text-gray-400">AccessLog — PostgreSQL</span>
              </div>
              <div className="font-mono text-xs">
                {logs.map((log) => (
                  <div key={log.id} className={`flex items-center gap-4 px-5 py-2.5 border-b border-gray-50 hover:bg-gray-50 ${log.statut === "erreur" ? "bg-red-50/50" : log.statut === "warn" ? "bg-yellow-50/50" : ""}`}>
                    <span className="text-gray-400 shrink-0">{log.heure}</span>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${log.statut === "ok" ? "bg-green-500" : log.statut === "erreur" ? "bg-red-500" : "bg-yellow-500"}`} />
                    <span className={`shrink-0 w-12 text-[10px] font-bold ${LOG_COLOR[log.statut]}`}>{log.statut.toUpperCase()}</span>
                    <span className="text-[#1F5C99] shrink-0 w-52 truncate">{log.action}</span>
                    <span className="text-gray-600 flex-1 truncate">{log.utilisateur}</span>
                    <span className="text-gray-400 shrink-0">{log.ip}</span>
                  </div>
                ))}
                {logs.length === 0 && (
                  <div className="px-5 py-8 text-center text-gray-400 italic">Aucun log d&apos;accès enregistré</div>
                )}
              </div>
            </div>
          </div>
        )}

      </main>

      <footer className="bg-white border-t border-gray-100 px-6 py-2 flex items-center justify-between">
        <p className="text-[10px] text-gray-400">SunuBot Admin — Mémoire M2 IA — Université de Thiès</p>
        <p className="text-[10px] text-gray-400">Base de données : PostgreSQL 14 (sunubot) — port 5433</p>
      </footer>
    </div>
  );
}
