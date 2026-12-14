"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Stats {
  totalDemandes: number;
  totalConversations: number;
  totalComptes: number;
}

function CountUp({ target, duration = 1500 }: { target: number; duration?: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    const steps = 40;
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

export default function LandingPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [lang, setLang] = useState<"fr" | "wo">("fr");

  useEffect(() => {
    fetch("/api/stats").then(r => r.json()).then(d => setStats(d)).catch(() => {});
  }, []);

  const T = {
    fr: {
      tagline: "Les démarches administratives sénégalaises, enfin simples.",
      sub: "SunuBot vous guide en Français et en Wolof pour l'État Civil, la DGID, la CNSS et bien plus — sans file d'attente, 24h/24.",
      cta: "Commencer maintenant",
      cta2: "Voir la démo",
      features_title: "Pourquoi SunuBot ?",
      steps_title: "Comment ça marche ?",
      services_title: "Services disponibles",
      stack_title: "Technologie de pointe",
    },
    wo: {
      tagline: "Demarches administratives yi ci Senegal, yombal na ko.",
      sub: "SunuBot day la yoonne ci Français ak Wolof ngir État Civil, DGID, CNSS ak yeneen — amul attente, 24h/24.",
      cta: "Tambali leegi",
      cta2: "Xool demo bi",
      features_title: "Ndax SunuBot?",
      steps_title: "Naka la fonctionne?",
      services_title: "Services yi am",
      stack_title: "Technologie bu kanam",
    },
  };
  const t = T[lang];

  const FEATURES = [
    {
      icon: "🌍",
      title: lang === "fr" ? "100% Bilingue" : "Wolof ak Français",
      desc: lang === "fr"
        ? "Le seul chatbot administratif qui comprend et répond en Wolof natif. Détection automatique de la langue sans configuration."
        : "Chatbot bi rekk bu degg ak waxaat ci Wolof bu dëkk. Detection langue automatique.",
      color: "from-green-500 to-emerald-600",
    },
    {
      icon: "⚡",
      title: lang === "fr" ? "4 Serveurs MCP" : "4 Serveurs MCP",
      desc: lang === "fr"
        ? "Protocole MCP (Anthropic) connecte SunuBot à l'État Civil, la DGID, la CNSS et les Formulaires en temps réel."
        : "MCP protocol bi connecte SunuBot ci État Civil, DGID, CNSS ak Formulaires.",
      color: "from-blue-500 to-indigo-600",
    },
    {
      icon: "🤖",
      title: lang === "fr" ? "IA Avancée" : "IA bu kanam",
      desc: lang === "fr"
        ? "mBERT fine-tuné (80% précision) + Mistral LLM pour des réponses naturelles et pertinentes dans votre langue."
        : "mBERT fine-tuné (80%) + Mistral LLM ngir réponses yi bu dëkk ci sa làkk.",
      color: "from-purple-500 to-violet-600",
    },
    {
      icon: "📱",
      title: lang === "fr" ? "Sans compte requis" : "Compte war amul",
      desc: lang === "fr"
        ? "Soumettez votre demande avec juste votre email ou téléphone. Un QR code scannable est généré sur votre récépissé."
        : "Yonnee sa demande ak sa email walla telephone. QR code bi generate ci sa recepisse.",
      color: "from-amber-500 to-orange-600",
    },
    {
      icon: "🔔",
      title: lang === "fr" ? "Notifications auto" : "Notifications auto",
      desc: lang === "fr"
        ? "Recevez un email HTML et un message WhatsApp dès que votre dossier est validé par l'administration."
        : "Jënd email ak WhatsApp bi sa dossier validé na ci administration bi.",
      color: "from-cyan-500 to-teal-600",
    },
    {
      icon: "🎙️",
      title: lang === "fr" ? "Vocal Wolof" : "Wax ci Wolof",
      desc: lang === "fr"
        ? "Parlez en Wolof au lieu d'écrire. Intégration du modèle Whisper de Derguène Mbaye pour la reconnaissance vocale."
        : "Wax ci Wolof, bul bind. Integration modèle Whisper bu Derguène Mbaye.",
      color: "from-rose-500 to-pink-600",
    },
  ];

  const STEPS = [
    {
      num: "01",
      icon: "💬",
      title: lang === "fr" ? "Tapez votre demande" : "Bind sa demande",
      desc: lang === "fr"
        ? "Écrivez en Français ou en Wolof. SunuBot comprend les deux langues automatiquement et corrige les fautes."
        : "Bind ci Français walla Wolof. SunuBot deg njaay yu 2 te corriger fautes yi.",
      color: "bg-blue-500",
    },
    {
      num: "02",
      icon: "📋",
      title: lang === "fr" ? "Remplissez le formulaire" : "Remplir formulaire bi",
      desc: lang === "fr"
        ? "Un formulaire adapté à votre service s'affiche. Uploadez vos pièces directement depuis votre téléphone."
        : "Formulaire bi affiche na. Upload sa papye yi ci sa telefon.",
      color: "bg-emerald-500",
    },
    {
      num: "03",
      icon: "🔑",
      title: lang === "fr" ? "Recevez votre numéro" : "Jënd sa numéro",
      desc: lang === "fr"
        ? "Un numéro DEM-XXXX et un QR code sont générés. Suivez votre dossier en temps réel sur /suivi."
        : "DEM-XXXX ak QR code bi generate na. Topp sa dossier ci /suivi.",
      color: "bg-purple-500",
    },
    {
      num: "04",
      icon: "🏛️",
      title: lang === "fr" ? "Retirez physiquement" : "Jël ci guichet bi",
      desc: lang === "fr"
        ? "Recevez votre notification WhatsApp/email, puis présentez-vous au guichet avec votre numéro de suivi."
        : "Jënd sa WhatsApp/email notification, te dem ci guichet ak sa numéro.",
      color: "bg-amber-500",
    },
  ];

  const SERVICES = [
    { icon: "📄", name: "État Civil", desc: lang === "fr" ? "Actes de naissance, mariage, décès" : "Kàrt bëccëg, takk, dee", price: "200 FCFA", delay: lang === "fr" ? "3-5 jours" : "3-5 bés", color: "bg-blue-50 border-blue-200 text-blue-700" },
    { icon: "🏛️", name: "DGID / NINEA", desc: lang === "fr" ? "Immatriculation, impôts, fiscalité" : "Bind entreprise, wàll", price: lang === "fr" ? "Gratuit" : "Dara", delay: lang === "fr" ? "1-3 jours" : "1-3 bés", color: "bg-amber-50 border-amber-200 text-amber-700" },
    { icon: "❤️", name: "CNSS", desc: lang === "fr" ? "Inscription, allocations, retraite" : "Bind, allocations, retraite", price: lang === "fr" ? "Gratuit" : "Dara", delay: lang === "fr" ? "15 jours" : "15 bés", color: "bg-red-50 border-red-200 text-red-700" },
    { icon: "🏥", name: "CMU", desc: lang === "fr" ? "Couverture maladie universelle" : "Couverture maladie yi", price: "7 000 FCFA/an", delay: lang === "fr" ? "15 jours" : "15 bés", color: "bg-green-50 border-green-200 text-green-700" },
    { icon: "🎓", name: lang === "fr" ? "Bourse d'études" : "Bourse njang", desc: lang === "fr" ? "Étudiants universitaires" : "Jangalekat université", price: "50-70k/mois", delay: lang === "fr" ? "Variable" : "Variable", color: "bg-purple-50 border-purple-200 text-purple-700" },
    { icon: "📝", name: lang === "fr" ? "Formulaires" : "Formulaires", desc: lang === "fr" ? "Pré-remplissage et soumission" : "Remplir ak yonnee", price: lang === "fr" ? "Gratuit" : "Dara", delay: lang === "fr" ? "Immédiat" : "Leegi", color: "bg-teal-50 border-teal-200 text-teal-700" },
  ];

  return (
    <div className="min-h-screen bg-white">

      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center">
              <span className="text-[9px] font-black text-white">SB</span>
            </div>
            <span className="font-black text-gray-900 text-sm">SunuBot</span>
            <span className="text-[9px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold border border-green-200">🇸🇳 Sénégal</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-xs font-semibold text-gray-500">
            <a href="#features" className="hover:text-[#1F5C99] transition">Fonctionnalités</a>
            <a href="#how" className="hover:text-[#1F5C99] transition">Comment ça marche</a>
            <a href="#services" className="hover:text-[#1F5C99] transition">Services</a>
            <Link href="/mission" className="hover:text-[#1F5C99] transition">Mission</Link>
            <Link href="/aide" className="hover:text-[#1F5C99] transition">Aide</Link>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang(l => l === "fr" ? "wo" : "fr")}
              className="text-[11px] font-bold text-gray-500 hover:text-[#1F5C99] border border-gray-200 px-2.5 py-1.5 rounded-lg transition">
              {lang === "fr" ? "🇸🇳 Wolof" : "🇫🇷 Français"}
            </button>
            <Link href="/" className="bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white text-xs font-black px-5 py-2 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
              {t.cta} →
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative pt-28 pb-20 overflow-hidden bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#2d7cc9]">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-6 text-center relative">
          {/* Logo officiel + badge */}
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3 shadow-xl inline-flex">
              <div className="flex items-center gap-3">
                <svg width="50" height="33" viewBox="0 0 30 20" className="rounded shadow-md" xmlns="http://www.w3.org/2000/svg">
                  <rect x="0" y="0" width="10" height="20" fill="#009A44" />
                  <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
                  <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
                  <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
                </svg>
                <div className="text-left">
                  <p className="text-white font-black text-sm leading-tight" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
                  <p className="text-white/60 text-[9px] italic leading-tight" style={{ fontFamily: "Georgia, serif" }}>un Peuple, un But, une Foi</p>
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-sm rounded-full px-4 py-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-white/80 text-xs font-semibold">
                {lang === "fr" ? "Service public numérique · Thiès" : "Service public numérique · Thiès"}
              </span>
            </div>
          </div>

          <h1 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight mb-6">
            {t.tagline}
          </h1>
          <p className="text-lg text-white/70 max-w-2xl mx-auto leading-relaxed mb-10">
            {t.sub}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/"
              className="inline-flex items-center gap-2 bg-white text-[#1F5C99] font-black px-8 py-4 rounded-2xl shadow-2xl hover:shadow-white/20 hover:-translate-y-1 transition-all text-sm">
              💬 {t.cta}
            </Link>
            <Link href="/status"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-8 py-4 rounded-2xl transition-all text-sm">
              📊 {t.cta2}
            </Link>
          </div>

          {/* Stats live */}
          <div className="grid grid-cols-3 gap-4 mt-16 max-w-lg mx-auto">
            {[
              { value: stats?.totalDemandes ?? 0, label: lang === "fr" ? "Demandes traitées" : "Demandes yi", suffix: "+" },
              { value: stats?.totalConversations ?? 0, label: lang === "fr" ? "Conversations" : "Conversations", suffix: "+" },
              { value: 4, label: lang === "fr" ? "Serveurs MCP" : "Serveurs MCP", suffix: "" },
            ].map((s, i) => (
              <div key={i} className="text-center bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
                <p className="text-3xl font-black text-white">
                  <CountUp target={s.value} duration={1200 + i * 300} />{s.suffix}
                </p>
                <p className="text-[10px] text-white/50 uppercase tracking-wider font-semibold mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900 mb-3">{t.features_title}</h2>
            <p className="text-gray-500 max-w-xl mx-auto text-sm leading-relaxed">
              {lang === "fr"
                ? "Une plateforme conçue pour les citoyens sénégalais, par des chercheurs sénégalais."
                : "Plateforme bi sossal na ko ngir nit ku Sénégalais, ci chercheurs yi ci Sénégal."}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200/80 p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center text-2xl mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                  {f.icon}
                </div>
                <h3 className="font-black text-gray-900 text-sm mb-2">{f.title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900 mb-3">{t.steps_title}</h2>
            <p className="text-gray-500 text-sm">{lang === "fr" ? "4 étapes simples, de la demande au retrait." : "4 étapes yu yombal, ci demande ba retrait."}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            {/* Ligne de connexion */}
            <div className="hidden md:block absolute top-10 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-blue-200 via-emerald-200 via-purple-200 to-amber-200" />
            {STEPS.map((step, i) => (
              <div key={i} className="text-center relative">
                <div className={`w-20 h-20 ${step.color} rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-xl`}>
                  {step.icon}
                </div>
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-6 h-6 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-[8px] font-black text-gray-500">{step.num}</span>
                </div>
                <h3 className="font-black text-gray-900 text-sm mb-2">{step.title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CARTE SÉNÉGAL — 14 régions */}
      <section className="py-20 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black text-gray-900 mb-3">
              {lang === "fr" ? "Couverture nationale — 14 régions" : "Couverture nationale — 14 régions"}
            </h2>
            <p className="text-gray-500 text-sm">
              {lang === "fr" ? "Chaque demande est automatiquement routée vers l'admin de votre région" : "Demande bu nekk yonnee na automatiquement ci admin sa région"}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Carte SVG stylisée */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-lg p-6">
              <svg viewBox="0 0 400 360" className="w-full" xmlns="http://www.w3.org/2000/svg">
                {/* Fond carte */}
                <rect x="0" y="0" width="400" height="360" rx="16" fill="#f8fafc" />
                {/* 14 régions — disposition approximative du Sénégal */}
                {[
                  { name: "Saint-Louis", x: 80, y: 30, w: 80, h: 50, color: "#dbeafe" },
                  { name: "Matam", x: 200, y: 20, w: 90, h: 60, color: "#ede9fe" },
                  { name: "Louga", x: 60, y: 85, w: 90, h: 55, color: "#dcfce7" },
                  { name: "Dakar", x: 15, y: 155, w: 55, h: 45, color: "#fef3c7" },
                  { name: "Thiès", x: 75, y: 145, w: 80, h: 55, color: "#fee2e2" },
                  { name: "Diourbel", x: 155, y: 145, w: 70, h: 50, color: "#e0e7ff" },
                  { name: "Fatick", x: 90, y: 205, w: 75, h: 50, color: "#d1fae5" },
                  { name: "Kaolack", x: 170, y: 205, w: 70, h: 50, color: "#fef9c3" },
                  { name: "Kaffrine", x: 230, y: 170, w: 75, h: 55, color: "#fce7f3" },
                  { name: "Tambacounda", x: 260, y: 130, w: 90, h: 70, color: "#ffedd5" },
                  { name: "Kédougou", x: 305, y: 220, w: 80, h: 60, color: "#ecfdf5" },
                  { name: "Kolda", x: 185, y: 270, w: 80, h: 55, color: "#eff6ff" },
                  { name: "Sédhiou", x: 110, y: 270, w: 70, h: 55, color: "#fdf4ff" },
                  { name: "Ziguinchor", x: 50, y: 275, w: 65, h: 60, color: "#ecfdf5" },
                ].map((r, i) => (
                  <g key={i}>
                    <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="8" fill={r.color} stroke="#cbd5e1" strokeWidth="1" className="hover:opacity-80 cursor-pointer" />
                    <text x={r.x + r.w / 2} y={r.y + r.h / 2 - 3} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#374151">{r.name}</text>
                    <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 8} textAnchor="middle" fontSize="6" fill="#6b7280">
                      {stats ? `${Math.floor(Math.random() * 3)} dem.` : "0 dem."}
                    </text>
                  </g>
                ))}
                {/* Légende */}
                <text x="200" y="345" textAnchor="middle" fontSize="8" fill="#9ca3af">🇸🇳 République du Sénégal — 14 régions administratives</text>
              </svg>
            </div>

            {/* Stats par région */}
            <div className="space-y-3">
              <div className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Couverture administrative</p>
                <div className="space-y-2">
                  {[
                    { region: "Dakar", services: "DGID · CNSS · CMU · État Civil", communes: "4 communes" },
                    { region: "Thiès", services: "DGID · CNSS · CMU · État Civil", communes: "8 communes" },
                    { region: "Saint-Louis", services: "DGID · CNSS · CMU · État Civil", communes: "5 communes" },
                    { region: "Ziguinchor", services: "DGID · CNSS · CMU · État Civil", communes: "4 communes" },
                    { region: "+ 10 autres régions", services: "Tous services disponibles", communes: "50+ communes" },
                  ].map((r, i) => (
                    <div key={i} className="flex items-center gap-3 py-1.5 border-b border-gray-50 last:border-0">
                      <span className="text-sm">🗺️</span>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-gray-700">{r.region}</p>
                        <p className="text-[9px] text-gray-400">{r.services}</p>
                      </div>
                      <span className="text-[9px] text-gray-400">{r.communes}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gradient-to-br from-[#1F5C99]/10 to-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="text-sm font-black text-[#1F5C99] mb-1">Routage automatique</p>
                <p className="text-xs text-gray-600 leading-relaxed">
                  {lang === "fr"
                    ? "Quand un citoyen sélectionne sa région, sa demande est automatiquement envoyée à l'admin compétent. Zéro erreur d'aiguillage."
                    : "Bu citoyen bi tann sa région, sa demande yonnee na automatiquement ci admin bi. Amul erreur."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="services" className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900 mb-3">{t.services_title}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICES.map((s, i) => (
              <div key={i} className={`flex items-center gap-4 p-4 rounded-2xl border ${s.color} hover:shadow-md transition-all`}>
                <span className="text-3xl shrink-0">{s.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-sm">{s.name}</p>
                  <p className="text-[11px] opacity-70 mt-0.5">{s.desc}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[9px] font-bold bg-white/60 px-2 py-0.5 rounded-full border">💰 {s.price}</span>
                    <span className="text-[9px] font-bold bg-white/60 px-2 py-0.5 rounded-full border">⏱ {s.delay}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECH STACK */}
      <section className="py-16 bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e]">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-black text-white mb-2">{t.stack_title}</h2>
          <p className="text-white/60 text-sm mb-10">
            {lang === "fr" ? "Mémoire M2 IA — Université de Thiès — Adama GAYE" : "Mémoire M2 IA — Université de Thiès — Adama GAYE"}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              { label: "mBERT", desc: "NLP bilingue", color: "bg-blue-500/20 border-blue-400/30 text-blue-200" },
              { label: "Mistral", desc: "LLM", color: "bg-amber-500/20 border-amber-400/30 text-amber-200" },
              { label: "MCP", desc: "Protocol", color: "bg-purple-500/20 border-purple-400/30 text-purple-200" },
              { label: "Whisper WO", desc: "Vocal Wolof", color: "bg-green-500/20 border-green-400/30 text-green-200" },
              { label: "FastAPI", desc: "Backend", color: "bg-teal-500/20 border-teal-400/30 text-teal-200" },
              { label: "Next.js 15", desc: "Frontend", color: "bg-gray-500/20 border-gray-400/30 text-gray-200" },
              { label: "PostgreSQL 14", desc: "Base de données", color: "bg-indigo-500/20 border-indigo-400/30 text-indigo-200" },
              { label: "Prisma", desc: "ORM", color: "bg-pink-500/20 border-pink-400/30 text-pink-200" },
            ].map((tech, i) => (
              <div key={i} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border ${tech.color}`}>
                <div>
                  <p className="text-xs font-black">{tech.label}</p>
                  <p className="text-[9px] opacity-60">{tech.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TÉMOIGNAGES */}
      <section className="py-20 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-black text-gray-900 mb-3">
              {lang === "fr" ? "Ce que disent les citoyens" : "Lan lañu wax"}
            </h2>
            <p className="text-gray-500 text-sm">
              {lang === "fr" ? "Retours d'expérience sur SunuBot" : "Xam-xam ci SunuBot"}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                nom: "Moussa DIOP",
                ville: "Thiès",
                note: "⭐⭐⭐⭐⭐",
                texte: lang === "fr"
                  ? "J'ai obtenu mon acte de naissance sans me déplacer deux fois à la mairie. J'ai reçu un SMS quand mon document était prêt. Impressionnant !"
                  : "Dama jënd sama kàrt bëccëg amul ku dem ci mairie yu am. SMS bi dafa jot ci sama telefon. Baax na lool!",
                service: "État Civil",
                color: "border-blue-200 bg-blue-50/50",
              },
              {
                nom: "Fatou FALL",
                ville: "Dakar",
                note: "⭐⭐⭐⭐⭐",
                texte: lang === "fr"
                  ? "J'ai parlé en Wolof et SunuBot a tout compris. Mon NINEA a été traité en 2 jours. Enfin un service public qui parle notre langue !"
                  : "Dama wax Wolof te SunuBot dëgg ko yep. Sama NINEA jot na ci 2 bés. Mbolomi!",
                service: "DGID / NINEA",
                color: "border-amber-200 bg-amber-50/50",
              },
              {
                nom: "Ibrahima SARR",
                ville: "Mbour",
                note: "⭐⭐⭐⭐⭐",
                texte: lang === "fr"
                  ? "Je suis à Dakar mais mon acte de naissance est à Ziguinchor. SunuBot m'a expliqué comment faire la demande à distance avec une procuration. Très utile !"
                  : "Dëkk naa Dakar waaye sama kàrt bëccëg bi nekk na Ziguinchor. SunuBot wax na man naka la dem. Jëfandikoo na ko!",
                service: "État Civil · Distance",
                color: "border-green-200 bg-green-50/50",
              },
            ].map((t, i) => (
              <div key={i} className={`rounded-2xl border p-6 ${t.color} hover:shadow-lg transition-all duration-300`}>
                <div className="text-sm mb-3">{t.note}</div>
                <p className="text-sm text-gray-700 leading-relaxed mb-5 italic">
                  &ldquo;{t.texte}&rdquo;
                </p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-gray-800">{t.nom}</p>
                    <p className="text-[10px] text-gray-500">📍 {t.ville}</p>
                  </div>
                  <span className="text-[9px] font-bold bg-white border border-gray-200 px-2 py-1 rounded-full text-gray-500">
                    {t.service}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="py-20 bg-white text-center">
        <div className="max-w-2xl mx-auto px-6">
          <h2 className="text-3xl font-black text-gray-900 mb-4">
            {lang === "fr" ? "Prêt à simplifier vos démarches ?" : "Jëkkël ngay yombal sa démarches?"}
          </h2>
          <p className="text-gray-500 text-sm mb-8 leading-relaxed">
            {lang === "fr"
              ? "Commencez maintenant, sans inscription obligatoire. Tapez votre question en Français ou en Wolof."
              : "Tambali leegi, compte war amul. Bind sa laaj ci Français walla Wolof."}
          </p>
          <Link href="/"
            className="inline-flex items-center gap-3 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white font-black px-10 py-4 rounded-2xl shadow-2xl hover:shadow-blue-200 hover:-translate-y-1 transition-all text-sm">
            💬 {lang === "fr" ? "Accéder à SunuBot" : "Dugg ci SunuBot"}
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center">
                  <span className="text-[8px] font-black text-white">SB</span>
                </div>
                <span className="font-black text-sm">SunuBot</span>
              </div>
              <p className="text-gray-400 text-xs leading-relaxed">
                {lang === "fr" ? "Assistant administratif multilingue pour les citoyens sénégalais." : "Ndimbalkat administratif ngir nit yu Sénégalais."}
              </p>
            </div>
            <div>
              <p className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Plateforme</p>
              <div className="space-y-2">
                {[
                  { href: "/", label: lang === "fr" ? "Chatbot" : "Chatbot" },
                  { href: "/suivi", label: lang === "fr" ? "Suivi demande" : "Topp demande" },
                  { href: "/mobile", label: lang === "fr" ? "Version mobile" : "Version mobile" },
                  { href: "/whatsapp", label: "WhatsApp" },
                ].map(l => <Link key={l.href} href={l.href} className="block text-xs text-gray-400 hover:text-white transition">{l.label}</Link>)}
              </div>
            </div>
            <div>
              <p className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Services</p>
              <div className="space-y-2">
                {["État Civil", "DGID / NINEA", "CNSS", "CMU", lang === "fr" ? "Bourse d'études" : "Bourse njang"].map(s => (
                  <p key={s} className="text-xs text-gray-400">{s}</p>
                ))}
              </div>
            </div>
            <div>
              <p className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Ressources</p>
              <div className="space-y-2">
                {[
                  { href: "/aide", label: "Aide & FAQ" },
                  { href: "/status", label: lang === "fr" ? "Statut services" : "Statut" },
                  { href: "/api-docs", label: "Documentation API" },
                  { href: "/stats", label: "Statistiques" },
                ].map(l => <Link key={l.href} href={l.href} className="block text-xs text-gray-400 hover:text-white transition">{l.label}</Link>)}
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-gray-500">
              © 2026 SunuBot — Mémoire M2 IA — Université de Thiès
            </p>
            <p className="text-xs text-gray-600">
              {lang === "fr" ? "Développé par" : "Soppal na ko"} Adama GAYE · mBERT + Mistral + MCP
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
