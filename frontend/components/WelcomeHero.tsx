"use client";

import { useEffect, useState } from "react";

interface UIText {
  welcome: string;
  subtitle: string;
  hint: string;
}

interface WelcomeHeroProps {
  uiLang: "fr" | "wo";
  t: UIText;
  sendMessage: (msg: string) => void;
}

function CountUp({ target, duration = 1200 }: { target: number; duration?: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    const steps = 30;
    const inc = target / steps;
    let cur = 0;
    const timer = setInterval(() => {
      cur += inc;
      if (cur >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(cur));
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration]);
  return <>{count}</>;
}

interface LiveStats {
  totalDemandes: number;
  totalConversations: number;
  totalComptes: number;
}

export default function WelcomeHero({ uiLang, t, sendMessage }: WelcomeHeroProps) {
  const [visible, setVisible] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveStats | null>(null);

  useEffect(() => { const t = setTimeout(() => setVisible(true), 100); return () => clearTimeout(t); }, []);

  useEffect(() => {
    fetch("/api/stats")
      .then(r => r.json())
      .then(d => setLiveStats({ totalDemandes: d.totalDemandes || 0, totalConversations: d.totalConversations || 0, totalComptes: d.totalComptes || 0 }))
      .catch(() => {});
  }, []);

  const STATS = [
    { value: liveStats?.totalDemandes ?? 0, suffix: liveStats && liveStats.totalDemandes === 0 ? "" : "+", label: uiLang === "wo" ? "Demandes" : "Demandes", icon: "📋" },
    { value: liveStats?.totalConversations ?? 0, suffix: liveStats && liveStats.totalConversations === 0 ? "" : "+", label: uiLang === "wo" ? "Conversations" : "Conversations", icon: "💬" },
    { value: 4, suffix: "", label: uiLang === "wo" ? "Serveurs MCP" : "Serveurs MCP", icon: "🔗" },
    { value: 2, suffix: "", label: uiLang === "wo" ? "Langues" : "Langues", icon: "🌍" },
  ];

  const SERVICES = [
    {
      icon: "📄", label: uiLang === "wo" ? "Bind état civil" : "État Civil",
      desc: uiLang === "wo" ? "Kàrt bëccëg, takk, dee" : "Acte naissance, mariage",
      info: uiLang === "wo" ? "200 FCFA · 3-5 bés" : "200 FCFA · 3-5 jours",
      message: uiLang === "wo" ? "Dama begg sama kart becceg" : "Je veux mon acte de naissance",
      gradient: "from-blue-500 to-blue-700", badge: uiLang === "wo" ? "Jëkkël" : "Populaire",
    },
    {
      icon: "🏛️", label: uiLang === "wo" ? "DGID / NINEA" : "DGID / NINEA",
      desc: uiLang === "wo" ? "Bind entreprise, wàll" : "Immatriculation, impôts",
      info: uiLang === "wo" ? "Dara · 1-3 bés" : "Gratuit · 1-3 jours",
      message: uiLang === "wo" ? "Dama begg NINEA ngir sama entreprise" : "Je veux obtenir un NINEA",
      gradient: "from-amber-500 to-orange-600", badge: null,
    },
    {
      icon: "❤️", label: uiLang === "wo" ? "CNSS" : "CNSS",
      desc: uiLang === "wo" ? "Bind, allocations, retraite" : "Inscription, allocations, retraite",
      info: uiLang === "wo" ? "Dara · 15 bés" : "Gratuit · 15 jours",
      message: uiLang === "wo" ? "Dama begg bind ci CNSS" : "Je veux m'inscrire à la CNSS",
      gradient: "from-rose-500 to-red-600", badge: null,
    },
    {
      icon: "🏥", label: uiLang === "wo" ? "CMU" : "CMU / Santé",
      desc: uiLang === "wo" ? "Couverture maladie yi" : "Couverture maladie universelle",
      info: uiLang === "wo" ? "7 000 FCFA/an · 80% yëgël" : "7 000 FCFA/an · 80% pris en charge",
      message: uiLang === "wo" ? "Dama begg bind ci CMU" : "Je veux m'inscrire à la CMU",
      gradient: "from-green-500 to-emerald-600", badge: uiLang === "wo" ? "Yëngël" : "Nouveau",
    },
    {
      icon: "🎓", label: uiLang === "wo" ? "Bourse njang" : "Bourse d'études",
      desc: uiLang === "wo" ? "Université, formation" : "Étudiants université",
      info: uiLang === "wo" ? "50-70k FCFA/weer" : "50-70k FCFA/mois",
      message: uiLang === "wo" ? "Dama bëgg bourse njang" : "Je veux demander une bourse d'études",
      gradient: "from-violet-500 to-purple-700", badge: null,
    },
    {
      icon: "🔍", label: uiLang === "wo" ? "Topp dossier" : "Suivi dossier",
      desc: uiLang === "wo" ? "Fan la sa demande nekk ?" : "Où en est ma demande ?",
      info: uiLang === "wo" ? "Temps réel · QR code" : "Temps réel · QR code",
      message: uiLang === "wo" ? "Dama begg topp sama demande" : "Je veux suivre mon dossier",
      gradient: "from-cyan-500 to-teal-600", badge: null,
    },
  ];

  return (
    <div className={`w-full max-w-3xl mx-auto space-y-4 transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

      {/* Hero Card */}
      <div className="relative bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#2d7cc9] rounded-3xl p-6 md:p-7 text-white shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none" />

        <div className="relative">
          {/* Logo + titre */}
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-3 py-2 shadow-xl shrink-0">
              <div className="flex items-center gap-2">
                <svg width="30" height="20" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0" y="0" width="10" height="20" fill="#009A44" />
                  <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
                  <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
                  <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
                </svg>
                <div>
                  <p className="text-white font-black text-[9px] leading-tight" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
                  <p className="text-white/50 text-[7px] italic leading-tight" style={{ fontFamily: "Georgia, serif" }}>un Peuple, un But, une Foi</p>
                </div>
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black tracking-tight leading-tight">{t.welcome}</h2>
              <p className="text-xs text-white/60 mt-0.5">{t.subtitle}</p>
            </div>
            {/* Badge live */}
            <div className="ml-auto flex items-center gap-1.5 bg-green-500/20 border border-green-400/30 px-3 py-1.5 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-[10px] text-green-300 font-semibold">En ligne</span>
            </div>
          </div>

          <p className="text-xs text-white/70 leading-relaxed max-w-lg mb-4">
            {uiLang === "wo"
              ? "Plateforme bi day la dimbalé ci demarches administratives yi — ci Wolof walla ci Français, 24h/24."
              : "Plateforme intelligente pour les démarches administratives au Sénégal — en Français ou Wolof, sans file d'attente."}
          </p>

          {/* Stats avec compteurs animés */}
          <div className="grid grid-cols-4 gap-2">
            {STATS.map((stat, i) => (
              <div key={i} className="text-center bg-white/10 backdrop-blur-sm rounded-xl p-2.5 border border-white/10 hover:bg-white/15 transition-all">
                <span className="text-base block mb-0.5">{stat.icon}</span>
                <p className="text-lg font-black tabular-nums">
                  {visible ? <CountUp target={stat.value} duration={1000 + i * 200} /> : 0}
                  {stat.suffix}
                </p>
                <p className="text-[8px] text-white/50 uppercase tracking-wider font-semibold leading-tight">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
            <span className="w-5 h-0.5 bg-[#1F5C99] rounded-full" />
            {uiLang === "wo" ? "Lan ngay soxla ?" : "Que souhaitez-vous faire ?"}
          </h3>
          <span className="text-[9px] text-gray-400">{uiLang === "wo" ? "Teral ci bouton bi" : "Cliquez pour commencer"} →</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          {SERVICES.map((item, i) => (
            <button
              key={i}
              onClick={() => sendMessage(item.message)}
              className={`group relative bg-gradient-to-br ${item.gradient} rounded-2xl p-3.5 text-white text-left transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-1 hover:scale-[1.02]`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 rounded-2xl transition-all duration-300" />
              {/* Badge */}
              {item.badge && (
                <span className="absolute top-2 right-2 text-[8px] font-black bg-white/25 px-1.5 py-0.5 rounded-full border border-white/30 leading-tight">
                  {item.badge}
                </span>
              )}
              <div className="relative">
                <span className="text-xl block mb-1.5 group-hover:scale-110 transition-transform duration-200">{item.icon}</span>
                <p className="text-xs font-bold leading-tight">{item.label}</p>
                <p className="text-[9px] text-white/60 mt-0.5 leading-tight">{item.desc}</p>
                <p className="text-[8px] text-white/40 mt-1 font-mono bg-black/15 px-1.5 py-0.5 rounded-full inline-block">{item.info}</p>
              </div>
              {/* Arrow on hover */}
              <span className="absolute bottom-2.5 right-3 text-white/0 group-hover:text-white/60 transition-all duration-200 text-xs">→</span>
            </button>
          ))}
        </div>
      </div>

      {/* Hint bar compacte */}
      <div className="flex items-center justify-between bg-white/60 backdrop-blur-sm rounded-2xl border border-gray-200/60 px-4 py-2.5 shadow-sm">
        <p className="text-[10px] text-gray-400 italic">{t.hint}</p>
        <div className="flex items-center gap-1 shrink-0">
          {[
            { label: "mBERT", color: "text-blue-600 bg-blue-50 border-blue-100" },
            { label: "Mistral", color: "text-amber-600 bg-amber-50 border-amber-100" },
            { label: "MCP", color: "text-purple-600 bg-purple-50 border-purple-100" },
            { label: "Wolof", color: "text-green-600 bg-green-50 border-green-100" },
          ].map((tech) => (
            <span key={tech.label} className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${tech.color}`}>
              {tech.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
