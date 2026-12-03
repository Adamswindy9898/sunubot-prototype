"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Server, Lock, Globe, Zap, Copy, Check } from "lucide-react";

const ENDPOINTS = [
  {
    method: "POST", path: "/api/chat", auth: false, category: "Chat",
    desc: "Envoyer un message au chatbot. Analyse NLP + routage MCP + réponse Mistral.",
    body: '{ "message": "Je veux mon acte de naissance", "langue": "auto" }',
    response: '{ "response": "...", "langue": "francais", "tools_used": ["etat_civil"], "analyse": {...} }',
  },
  {
    method: "GET", path: "/api/health", auth: false, category: "Monitoring",
    desc: "Vérifier la santé du système (PostgreSQL, NLP, Mistral).",
    body: null,
    response: '{ "status": "healthy", "services": { "postgres": { "status": "ok", "latency_ms": 12 }, ... } }',
  },
  {
    method: "GET", path: "/api/stats", auth: false, category: "Statistiques",
    desc: "Statistiques publiques : activité, langues, intentions.",
    body: null,
    response: '{ "total": 150, "parLangue": [...], "parIntent": [...], "parJour": [...] }',
  },
  {
    method: "POST", path: "/api/auth/login", auth: false, category: "Auth",
    desc: "Connexion citoyen. Retourne un token JWT.",
    body: '{ "email": "user@example.com", "motDePasse": "..." }',
    response: '{ "token": "eyJ...", "compte": { "id": "...", "prenom": "Adama", ... } }',
  },
  {
    method: "POST", path: "/api/auth/register", auth: false, category: "Auth",
    desc: "Inscription citoyen avec email et téléphone.",
    body: '{ "prenom": "Adama", "nom": "Gaye", "email": "...", "telephone": "+221...", "motDePasse": "..." }',
    response: '{ "token": "eyJ...", "compte": {...} }',
  },
  {
    method: "GET", path: "/api/admin?section=stats", auth: true, category: "Admin",
    desc: "Statistiques complètes du dashboard admin.",
    body: null,
    response: '{ "totalDemandes": 42, "totalComptes": 15, "totalConversations": 350, ... }',
  },
  {
    method: "GET", path: "/api/export/conversations", auth: true, category: "Admin",
    desc: "Export CSV de toutes les conversations NLP.",
    body: null,
    response: "Fichier CSV (text/csv)",
  },
  {
    method: "POST", path: "/api/satisfaction", auth: false, category: "Feedback",
    desc: "Soumettre un avis NPS/MOS ou une réaction sur un message.",
    body: '{ "nps": 9, "mos": 4, "commentaire": "Très utile !", "langue": "francais" }',
    response: '{ "success": true }',
  },
  {
    method: "POST", path: "http://localhost:8000/analyser", auth: false, category: "NLP",
    desc: "Analyse NLP directe : detection langue, intention, domaine, correction typo.",
    body: '{ "texte": "Dama begg sama kart becceg" }',
    response: '{ "analyse": { "langue": {...}, "intention": {...} }, "mode": "mbert+mistral" }',
  },
  {
    method: "POST", path: "http://localhost:8000/benchmark", auth: false, category: "NLP",
    desc: "Benchmark du pipeline NLP — temps de chaque etape (correction, normalisation, langue, TF-IDF, mBERT).",
    body: '{ "texte": "Je veux mon acte de naissance" }',
    response: '{ "timings_ms": { "correction": 0.1, "mbert_classification": 15.6 }, "total_ms": 20.4 }',
  },
  {
    method: "GET", path: "http://localhost:8000/rapport", auth: false, category: "NLP",
    desc: "Rapport complet du systeme NLP (modeles, corpus, securite, metriques, evaluation). Pour annexe memoire.",
    body: null,
    response: '{ "titre": "Rapport Systeme NLP", "modeles": {...}, "securite": {...}, "evaluation_rapide": {...} }',
  },
  {
    method: "GET", path: "http://localhost:8000/version", auth: false, category: "NLP",
    desc: "Informations systeme : Python, Torch, CUDA, Transformers, modeles charges, config securite.",
    body: null,
    response: '{ "api_version": "2.0.0", "torch": "2.6.0", "models": {...}, "security": {...} }',
  },
  {
    method: "GET", path: "http://localhost:8000/metrics", auth: false, category: "NLP",
    desc: "Metriques temps reel : requetes, latences, breakdowns par langue/intention, cache.",
    body: null,
    response: '{ "requests_total": 150, "latency_avg_ms": 45.2, "by_langue": {...}, "cache_size": 12 }',
  },
  {
    method: "GET", path: "/api/nlp-metrics", auth: false, category: "Monitoring",
    desc: "Proxy vers les metriques NLP du backend Python. Utilise par les pages /status et /stats.",
    body: null,
    response: '{ "requests_total": 150, "latency_avg_ms": 45.2, "by_langue": {...} }',
  },
];

const METHOD_COLORS: Record<string, string> = {
  GET: "bg-green-100 text-green-700 border-green-200",
  POST: "bg-blue-100 text-blue-700 border-blue-200",
  PATCH: "bg-yellow-100 text-yellow-700 border-yellow-200",
  DELETE: "bg-red-100 text-red-700 border-red-200",
};

const CATEGORIES = [...new Set(ENDPOINTS.map(e => e.category))];

export default function ApiDocsPage() {
  const [activeCategory, setActiveCategory] = useState("Chat");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="max-w-4xl mx-auto flex items-center gap-4 relative">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-black flex items-center gap-2 tracking-tight">
              <Server className="w-5 h-5" /> API Documentation
            </h1>
            <p className="text-white/60 text-sm mt-0.5">SunuBot REST API — Next.js 15 + FastAPI + PostgreSQL</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-2.5 py-1 rounded-full font-semibold">v2.0</span>
            <span className="text-[10px] bg-white/15 border border-white/20 px-2.5 py-1 rounded-full font-semibold">{ENDPOINTS.length} endpoints</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Info boxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">Base URL</p>
              <p className="text-[10px] text-gray-500 font-mono">http://localhost:5001</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <Zap className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">NLP Backend</p>
              <p className="text-[10px] text-gray-500 font-mono">http://localhost:8000</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
              <Lock className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-800">Auth Admin</p>
              <p className="text-[10px] text-gray-500">Header: <code className="bg-gray-100 px-1 rounded">x-admin-token</code></p>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                activeCategory === cat
                  ? "bg-[#1F5C99] text-white shadow-lg"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-[#1F5C99]/30"
              }`}>
              {cat}
            </button>
          ))}
        </div>

        {/* Endpoints */}
        <div className="space-y-4">
          {ENDPOINTS.filter(e => e.category === activeCategory).map((ep, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
              <div className="px-5 py-4 flex items-center gap-3 border-b border-gray-100/80">
                <span className={`text-[10px] font-bold px-3 py-1 rounded-lg border ${METHOD_COLORS[ep.method]}`}>
                  {ep.method}
                </span>
                <code className="text-sm font-mono text-gray-800 font-semibold flex-1">{ep.path}</code>
                {ep.auth && (
                  <span className="text-[9px] bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> Admin
                  </span>
                )}
              </div>
              <div className="px-5 py-4">
                <p className="text-xs text-gray-600 mb-3 leading-relaxed">{ep.desc}</p>
                {ep.body && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Request Body</p>
                      <button onClick={() => handleCopy(ep.body!, i * 2)} className="text-[10px] text-gray-400 hover:text-[#1F5C99] flex items-center gap-1 transition">
                        {copiedIdx === i * 2 ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                        {copiedIdx === i * 2 ? "Copié" : "Copier"}
                      </button>
                    </div>
                    <pre className="bg-gradient-to-br from-gray-900 to-gray-800 text-green-300 text-[11px] rounded-xl p-4 overflow-x-auto font-mono border border-gray-700/50">{ep.body}</pre>
                  </div>
                )}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Response</p>
                    <button onClick={() => handleCopy(ep.response, i * 2 + 1)} className="text-[10px] text-gray-400 hover:text-[#1F5C99] flex items-center gap-1 transition">
                      {copiedIdx === i * 2 + 1 ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                      {copiedIdx === i * 2 + 1 ? "Copié" : "Copier"}
                    </button>
                  </div>
                  <pre className="bg-gradient-to-br from-gray-900 to-gray-800 text-blue-300 text-[11px] rounded-xl p-4 overflow-x-auto font-mono border border-gray-700/50">{ep.response}</pre>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center py-8 space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
            {["Next.js 15", "FastAPI", "PostgreSQL 14", "Prisma", "mBERT", "Mistral", "MCP"].map((t) => (
              <span key={t} className="text-[10px] px-2.5 py-1 bg-gray-100 text-gray-500 rounded-full border border-gray-200 font-medium">{t}</span>
            ))}
          </div>
          <p className="text-xs text-gray-400"><strong>SunuBot API v2.0</strong> — {ENDPOINTS.length} endpoints documentés</p>
          <p className="text-[10px] text-gray-300">Mémoire M2 IA — Université de Thiès — Adama GAYE</p>
        </div>
      </main>
    </div>
  );
}
