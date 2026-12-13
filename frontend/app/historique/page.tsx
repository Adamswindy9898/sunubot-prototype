"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import {
  ArrowLeft,
  MessageSquare,
  Globe,
  Clock,
  Filter,
  BarChart3,
  Search,
  Shield,
} from "lucide-react";
import Link from "next/link";

interface ConversationEntry {
  id: string;
  message: string;
  langue: string;
  intent: string | null;
  domaine: string | null;
  compteId: string | null;
  createdAt: string;
}

interface Stats {
  total: number;
  par_langue: { langue: string; count: number }[];
  par_intent: { intent: string; count: number }[];
}

const INTENT_LABELS: Record<string, string> = {
  salutation: "Salutation",
  demande_document: "Demande de document",
  question_procedure: "Question procédure",
  question_lieu: "Localisation",
  question_cout: "Question coût",
  demande_inscription: "Inscription",
  suivi_demande: "Suivi demande",
  question_delai: "Question délai",
  inconnu: "Non classifié",
};

const INTENT_COLORS: Record<string, string> = {
  salutation: "bg-green-100 text-green-800",
  demande_document: "bg-blue-100 text-blue-800",
  question_procedure: "bg-purple-100 text-purple-800",
  question_lieu: "bg-amber-100 text-amber-800",
  question_cout: "bg-orange-100 text-orange-800",
  demande_inscription: "bg-indigo-100 text-indigo-800",
  suivi_demande: "bg-cyan-100 text-cyan-800",
  question_delai: "bg-pink-100 text-pink-800",
};

const LANGUE_FLAGS: Record<string, string> = {
  francais: "🇫🇷",
  wolof: "🇸🇳",
  mixte: "🌍",
};

export default function HistoriquePage() {
  const { compte } = useAuth();
  const [conversations, setConversations] = useState<ConversationEntry[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtreLang, setFiltreLang] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showStats, setShowStats] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (isAuthed) fetchData();
  }, [compte, filtreLang, isAuthed]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="relative bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl w-full max-w-sm p-8 border border-white/20">
          {/* Logo officiel */}
          <div className="flex justify-center mb-5">
            <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2.5">
                <svg width="40" height="27" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0" y="0" width="10" height="20" fill="#009A44" />
                  <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
                  <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
                  <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
                </svg>
                <div>
                  <p className="text-white font-black text-xs" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
                  <p className="text-white/50 text-[8px] italic" style={{ fontFamily: "Georgia, serif" }}>un Peuple, un But, une Foi</p>
                </div>
              </div>
            </div>
          </div>
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-white/15 border border-white/20 rounded-xl flex items-center justify-center mx-auto mb-3">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-black text-white">Historique NLP</h1>
            <p className="text-sm text-white/60 mt-1">Analyse des conversations SunuBot</p>
          </div>
          <div className="space-y-3">
            <input type="password" value={adminPass} onChange={(e) => setAdminPass(e.target.value)}
              placeholder="Mot de passe administrateur"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (adminPass === "admin2024") setIsAuthed(true);
                  else setAuthError("Mot de passe incorrect.");
                }
              }}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/50 transition" />
            {authError && <p className="text-xs text-red-300 bg-red-500/20 border border-red-400/30 rounded-lg px-3 py-2">{authError}</p>}
            <button onClick={() => {
              if (adminPass === "admin2024") setIsAuthed(true);
              else setAuthError("Mot de passe incorrect.");
            }} className="w-full bg-white text-[#1F5C99] py-3 rounded-xl text-sm font-black hover:bg-white/90 transition shadow-lg">
              Accéder à l&apos;historique
            </button>
          </div>
        </div>
      </div>
    );
  }

  const fetchData = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (compte) params.set("compteId", compte.id);
    if (filtreLang !== "all") params.set("langue", filtreLang);
    params.set("limit", "100");

    const res = await fetch(`/api/historique?${params}`);
    const data = await res.json();
    setConversations(data.conversations);
    setStats(data.stats);
    setLoading(false);
  };

  const filtered = conversations.filter((c) =>
    searchQuery
      ? c.message.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const groupByDate = (entries: ConversationEntry[]) => {
    const groups: Record<string, ConversationEntry[]> = {};
    for (const entry of entries) {
      const date = new Date(entry.createdAt).toLocaleDateString("fr-FR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(entry);
    }
    return groups;
  };

  const grouped = groupByDate(filtered);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      {/* Header gradient officiel */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-4 shadow-2xl sticky top-0 z-10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="max-w-5xl mx-auto relative flex items-center gap-4">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft size={18} />
          </Link>
          {/* Logo compact */}
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-1.5">
            <svg width="26" height="17" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="10" height="20" fill="#009A44" />
              <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
              <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
              <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
            </svg>
            <div className="hidden sm:block">
              <p className="text-white font-black text-[8px] leading-tight" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
            </div>
          </div>
          <div className="flex-1">
            <h1 className="font-black text-sm flex items-center gap-2">
              <Clock size={16} /> Historique NLP — SunuBot
            </h1>
            <p className="text-white/60 text-[10px]">Analyse des conversations · mBERT + Mistral</p>
          </div>
          <button onClick={() => setShowStats(!showStats)}
            className={`p-2 rounded-xl transition border ${showStats ? "bg-white/20 border-white/30" : "bg-white/10 border-white/20"}`}>
            <BarChart3 size={18} />
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Stats NLP visuelles */}
        {showStats && stats && (
          <div className="space-y-4">
            {/* Chiffres clés */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Conversations totales", value: stats.total, icon: "💬", color: "bg-blue-50 border-blue-200", textColor: "text-blue-700" },
                { label: "Langues détectées", value: stats.par_langue.length, icon: "🌍", color: "bg-green-50 border-green-200", textColor: "text-green-700" },
                { label: "Intentions classifiées", value: stats.par_intent.length, icon: "🧠", color: "bg-purple-50 border-purple-200", textColor: "text-purple-700" },
              ].map((s, i) => (
                <div key={i} className={`bg-white rounded-2xl border p-4 ${s.color}`}>
                  <span className="text-2xl block mb-1">{s.icon}</span>
                  <p className={`text-3xl font-black ${s.textColor}`}>{s.value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Langues — barres horizontales */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Globe size={14} /> Répartition par langue (mBERT)
                </h3>
                <div className="space-y-3">
                  {stats.par_langue.sort((a, b) => b.count - a.count).map((s) => {
                    const total = stats.par_langue.reduce((acc, x) => acc + x.count, 0) || 1;
                    const pct = Math.round((s.count / total) * 100);
                    const colors: Record<string, string> = { francais: "bg-blue-500", wolof: "bg-green-500", mixte: "bg-purple-500" };
                    return (
                      <div key={s.langue}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-gray-700">
                            {LANGUE_FLAGS[s.langue] || "🌐"} {s.langue.charAt(0).toUpperCase() + s.langue.slice(1)}
                          </span>
                          <span className="text-xs font-black text-gray-600">{s.count} <span className="text-gray-400 font-normal">({pct}%)</span></span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-700 ${colors[s.langue] || "bg-gray-400"}`}
                            style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Intentions — barres avec badges */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <BarChart3 size={14} /> Top intentions classifiées
                </h3>
                <div className="space-y-2.5">
                  {stats.par_intent.slice(0, 6).map((s) => {
                    const max = stats.par_intent[0]?.count || 1;
                    const pct = Math.round((s.count / max) * 100);
                    return (
                      <div key={s.intent} className="flex items-center gap-3">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 w-32 text-center truncate ${INTENT_COLORS[s.intent] || "bg-gray-100 text-gray-600"}`}>
                          {INTENT_LABELS[s.intent] || s.intent}
                        </span>
                        <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-[#1F5C99] to-[#2d7cc9] rounded-full transition-all duration-700"
                            style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-black text-gray-600 w-6 text-right">{s.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Rechercher dans l'historique..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            {["all", "francais", "wolof"].map((lang) => (
              <button
                key={lang}
                onClick={() => setFiltreLang(lang)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  filtreLang === lang
                    ? "bg-blue-600 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {lang === "all"
                  ? "Toutes"
                  : lang === "francais"
                  ? "🇫🇷 Français"
                  : "🇸🇳 Wolof"}
              </button>
            ))}
          </div>
        </div>

        {/* Conversations */}
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-slate-500">Chargement de l&apos;historique...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <MessageSquare size={48} className="text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">Aucune conversation trouvée</p>
            <p className="text-slate-400 text-sm mt-1">
              {searchQuery
                ? "Essayez un autre terme de recherche"
                : "Commencez à discuter avec SunuBot pour voir l'historique ici"}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(grouped).map(([date, entries]) => (
              <div key={date}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-px bg-slate-200 flex-1" />
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    {date}
                  </span>
                  <div className="h-px bg-slate-200 flex-1" />
                </div>
                <div className="space-y-3">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <div className="flex items-start gap-3">
                        {/* Avatar langue */}
                        <div className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-lg shadow-sm ${
                          entry.langue === "wolof" ? "bg-green-100 border border-green-200" : "bg-blue-100 border border-blue-200"
                        }`}>
                          {LANGUE_FLAGS[entry.langue] || "🌐"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-gray-800 text-sm leading-relaxed font-medium">
                            {entry.message}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {/* Badge langue */}
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                              entry.langue === "wolof" ? "bg-green-50 text-green-700 border-green-200" : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}>
                              {entry.langue === "wolof" ? "🇸🇳 Wolof" : "🇫🇷 Français"}
                            </span>
                            {entry.intent && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                                  INTENT_COLORS[entry.intent] ||
                                  "bg-gray-100 text-gray-600 border-gray-200"
                                }`}
                              >
                                🧠 {INTENT_LABELS[entry.intent] || entry.intent}
                              </span>
                            )}
                            {entry.domaine && entry.domaine !== "general" && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                {entry.domaine.toUpperCase()}
                              </span>
                            )}
                            <span className="text-xs text-slate-400 ml-auto">
                              {new Date(entry.createdAt).toLocaleTimeString(
                                "fr-FR",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
