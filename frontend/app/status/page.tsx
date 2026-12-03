"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, CheckCircle, XCircle, Clock, Activity, Zap, Globe, Brain, Download } from "lucide-react";

interface ServiceStatus {
  status: "ok" | "error";
  latency_ms: number;
  detail?: string;
}

interface HealthData {
  status: string;
  timestamp: string;
  services: Record<string, ServiceStatus>;
  uptime_seconds: number;
}

interface NLPMetrics {
  requests_total: number;
  errors: number;
  uptime_seconds: number;
  latency_avg_ms: number;
  latency_p95_ms: number;
  by_endpoint: Record<string, number>;
  by_langue: Record<string, number>;
  by_intent: Record<string, number>;
  cache_size: number;
  cache_max: number;
}

const SERVICE_INFO: Record<string, { label: string; desc: string; icon: string }> = {
  postgres: { label: "PostgreSQL 14", desc: "Base de données principale", icon: "🗄️" },
  nlp: { label: "Backend NLP", desc: "mBERT + Mistral (FastAPI)", icon: "🧠" },
  mistral: { label: "Mistral API", desc: "LLM cloud (mistral-small)", icon: "🤖" },
};

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}j ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function StatusPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [metrics, setMetrics] = useState<NLPMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [healthRes, metricsRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/nlp-metrics"),
      ]);
      const healthData = await healthRes.json();
      setHealth(healthData);
      if (metricsRes.ok) {
        const metricsData = await metricsRes.json();
        if (!metricsData.error) setMetrics(metricsData);
      }
      setLastCheck(new Date());
    } catch {
      setHealth(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchAll(), 0);
    const interval = setInterval(fetchAll, 30000);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, []);

  const allOk = health?.status === "healthy";
  const serviceCount = health ? Object.keys(health.services).length : 0;
  const okCount = health ? Object.values(health.services).filter(s => s.status === "ok").length : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="max-w-3xl mx-auto flex items-center gap-4 relative">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-black tracking-tight">Statut des services</h1>
            <p className="text-white/60 text-sm mt-0.5">Disponibilité en temps réel de SunuBot</p>
          </div>
          <button onClick={() => { fetchAll(); }} disabled={loading}
            className="p-2.5 hover:bg-white/10 rounded-xl transition disabled:opacity-50 border border-white/10">
            <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Status banner */}
        <div className={`rounded-2xl p-6 mb-6 text-center ${allOk ? "bg-green-50 border-2 border-green-200" : health ? "bg-amber-50 border-2 border-amber-200" : "bg-gray-50 border-2 border-gray-200"}`}>
          <div className={`w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center ${allOk ? "bg-green-100" : health ? "bg-amber-100" : "bg-gray-100"}`}>
            {loading ? (
              <RefreshCw className="w-8 h-8 text-gray-400 animate-spin" />
            ) : allOk ? (
              <CheckCircle className="w-8 h-8 text-green-600" />
            ) : (
              <XCircle className="w-8 h-8 text-amber-600" />
            )}
          </div>
          <h2 className={`text-2xl font-black ${allOk ? "text-green-700" : health ? "text-amber-700" : "text-gray-500"}`}>
            {loading ? "Vérification..." : allOk ? "Tous les systèmes sont opérationnels" : health ? "Service dégradé" : "Impossible de vérifier"}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {okCount}/{serviceCount} services actifs
            {health?.uptime_seconds ? ` — Uptime : ${formatUptime(health.uptime_seconds)}` : ""}
          </p>
        </div>

        {/* Services */}
        <div className="space-y-3">
          {health && Object.entries(health.services).map(([key, svc]) => {
            const info = SERVICE_INFO[key] || { label: key, desc: "", icon: "⚙️" };
            return (
              <div key={key} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
                <span className="text-2xl">{info.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-gray-800">{info.label}</h3>
                    <span className={`w-2.5 h-2.5 rounded-full ${svc.status === "ok" ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                  </div>
                  <p className="text-[11px] text-gray-500">{info.desc}</p>
                  {svc.detail && <p className="text-[10px] text-gray-400 mt-0.5">{svc.detail}</p>}
                </div>
                <div className="text-right">
                  <p className={`text-lg font-black ${svc.status === "ok" ? "text-green-600" : "text-red-600"}`}>
                    {svc.latency_ms}ms
                  </p>
                  <p className={`text-[10px] font-semibold ${svc.status === "ok" ? "text-green-500" : "text-red-500"}`}>
                    {svc.status === "ok" ? "Opérationnel" : "Hors ligne"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* NLP Metrics */}
        {metrics && (
          <div className="mt-8">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4" /> Metriques NLP en temps reel
            </h2>

            {/* Stats cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <Zap className="w-5 h-5 mx-auto text-blue-500 mb-1" />
                <p className="text-2xl font-black text-gray-800">{metrics.requests_total}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Requetes</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <Clock className="w-5 h-5 mx-auto text-green-500 mb-1" />
                <p className="text-2xl font-black text-gray-800">{metrics.latency_avg_ms}ms</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Latence moy.</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <Brain className="w-5 h-5 mx-auto text-purple-500 mb-1" />
                <p className="text-2xl font-black text-gray-800">{metrics.cache_size}/{metrics.cache_max}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Cache NLP</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <XCircle className="w-5 h-5 mx-auto text-red-500 mb-1" />
                <p className="text-2xl font-black text-gray-800">{metrics.errors}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">Erreurs</p>
              </div>
            </div>

            {/* By langue */}
            {Object.keys(metrics.by_langue).length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-4 mb-3">
                <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Requetes par langue
                </h3>
                <div className="space-y-2">
                  {Object.entries(metrics.by_langue).sort((a, b) => b[1] - a[1]).map(([lang, count]) => {
                    const total = Object.values(metrics.by_langue).reduce((a, b) => a + b, 0);
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={lang} className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-700 w-20">{lang === "francais" ? "Francais" : lang === "wolof" ? "Wolof" : lang}</span>
                        <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div className={`h-full rounded-full ${lang === "wolof" ? "bg-gradient-to-r from-green-400 to-green-600" : "bg-gradient-to-r from-blue-400 to-blue-600"}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-bold text-gray-600 w-16 text-right">{count} ({pct}%)</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* By intent */}
            {Object.keys(metrics.by_intent).length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-4 mb-3">
                <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5" /> Requetes par intention
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(metrics.by_intent).sort((a, b) => b[1] - a[1]).map(([intent, count]) => (
                    <span key={intent} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                      {intent.replace(/_/g, " ")} <strong className="text-purple-900">{count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* P95 + uptime */}
            <div className="flex items-center justify-center gap-4 text-[10px] text-gray-400 mt-2">
              <span>P95 latence : <strong>{metrics.latency_p95_ms}ms</strong></span>
              <span>|</span>
              <span>Uptime NLP : <strong>{formatUptime(metrics.uptime_seconds)}</strong></span>
            </div>

            {/* Download rapport button */}
            <div className="text-center mt-4">
              <button
                onClick={async () => {
                  try {
                    const res = await fetch("http://localhost:8000/rapport");
                    const data = await res.json();
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `sunubot_rapport_${new Date().toISOString().slice(0, 10)}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch {}
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1F5C99] text-white text-sm font-semibold rounded-lg hover:bg-[#174a7a] transition"
              >
                <Download className="w-4 h-4" /> Telecharger le rapport NLP
              </button>
            </div>
          </div>
        )}

        {/* Last check */}
        {lastCheck && (
          <div className="flex items-center justify-center gap-2 mt-6 text-xs text-gray-400">
            <Clock className="w-3 h-3" />
            Dernière vérification : {lastCheck.toLocaleTimeString("fr-FR")} — Rafraîchissement auto toutes les 30s
          </div>
        )}

        <div className="text-center py-8 text-xs text-gray-400">
          <p><strong>SunuBot</strong> — Plateforme de services administratifs intelligents</p>
          <p className="mt-1">Mémoire M2 IA — Université de Thiès — Adama GAYE</p>
        </div>
      </main>
    </div>
  );
}
