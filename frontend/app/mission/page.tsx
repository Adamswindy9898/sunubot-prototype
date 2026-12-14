"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function MissionPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header officiel */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')" }} />
        <div className="max-w-4xl mx-auto relative flex items-center gap-4">
          <Link href="/landing" className="p-2 hover:bg-white/10 rounded-xl transition"><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex items-center gap-3">
            <svg width="40" height="27" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="10" height="20" fill="#009A44" />
              <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
              <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
              <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
            </svg>
            <div>
              <h1 className="font-black text-xl">Notre Mission</h1>
              <p className="text-white/60 text-sm">SunuBot — Digitalisation des services publics sénégalais</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-16">

        {/* Vision */}
        <section className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-[#1F5C99]/10 border border-[#1F5C99]/20 rounded-full px-4 py-2 mb-6">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[#1F5C99] text-xs font-semibold">Projet de recherche M2 IA — Université de Thiès</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight mb-6">
            Rendre les services administratifs accessibles à <span className="text-[#1F5C99]">tous les Sénégalais</span>
          </h2>
          <p className="text-gray-600 text-lg leading-relaxed">
            SunuBot est une plateforme de chatbot multilingue Français/Wolof qui permet aux citoyens sénégalais
            d&apos;effectuer leurs démarches administratives sans file d&apos;attente, depuis leur téléphone, en leur langue maternelle.
          </p>
        </section>

        {/* Problème → Solution */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-red-50 border border-red-100 rounded-3xl p-8">
            <h3 className="text-xl font-black text-red-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">⚠️</span> Le problème
            </h3>
            <ul className="space-y-3 text-sm text-red-700">
              {[
                "80% des Sénégalais parlent Wolof mais les formulaires sont en Français",
                "Files d'attente de plusieurs heures dans les mairies",
                "Déplacements coûteux pour des demandes simples",
                "Manque d'information sur les procédures et les frais",
                "Aucun suivi des demandes pour les citoyens",
              ].map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-red-400 mt-0.5 shrink-0">✗</span> {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-green-50 border border-green-100 rounded-3xl p-8">
            <h3 className="text-xl font-black text-green-800 mb-4 flex items-center gap-2">
              <span className="text-2xl">✅</span> Notre solution
            </h3>
            <ul className="space-y-3 text-sm text-green-700">
              {[
                "Chatbot bilingue Français/Wolof — détection automatique de la langue",
                "Soumission de demandes en ligne sans se déplacer",
                "Numéro de suivi instantané par SMS/WhatsApp",
                "Réponses personnalisées sur frais, délais, lieux",
                "Administration multi-régionale — 14 régions du Sénégal",
              ].map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-green-500 mt-0.5 shrink-0">✓</span> {s}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Impact chiffré */}
        <section>
          <h3 className="text-2xl font-black text-gray-800 text-center mb-10">Impact national potentiel</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: "17M+", label: "Citoyens sénégalais", icon: "👥", color: "bg-blue-50 border-blue-200" },
              { value: "80%", label: "Parlent Wolof", icon: "🗣️", color: "bg-green-50 border-green-200" },
              { value: "14", label: "Régions couvertes", icon: "🗺️", color: "bg-purple-50 border-purple-200" },
              { value: "6+", label: "Services publics", icon: "🏛️", color: "bg-amber-50 border-amber-200" },
            ].map((s, i) => (
              <div key={i} className={`rounded-2xl border p-5 text-center ${s.color}`}>
                <span className="text-3xl block mb-2">{s.icon}</span>
                <p className="text-3xl font-black text-gray-800">{s.value}</p>
                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Services couverts */}
        <section>
          <h3 className="text-2xl font-black text-gray-800 text-center mb-8">Services publics connectés</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { icon: "📄", name: "État Civil", desc: "Actes de naissance, mariage, décès — toutes les communes", color: "bg-blue-50 border-blue-200" },
              { icon: "🏛️", name: "DGID", desc: "NINEA, impôts, situation fiscale — 14 centres régionaux", color: "bg-amber-50 border-amber-200" },
              { icon: "❤️", name: "CNSS", desc: "Inscription, allocations, retraite — 14 agences", color: "bg-red-50 border-red-200" },
              { icon: "🏥", name: "CMU", desc: "Couverture maladie universelle — 7 000 FCFA/an", color: "bg-green-50 border-green-200" },
              { icon: "🎓", name: "CROUS", desc: "Bourses nationales — 50 000 à 70 000 FCFA/mois", color: "bg-purple-50 border-purple-200" },
              { icon: "🪪", name: "CNI/Passeport", desc: "Renouvellement et démarches — commissariats régionaux", color: "bg-teal-50 border-teal-200" },
            ].map((s, i) => (
              <div key={i} className={`rounded-2xl border p-4 ${s.color}`}>
                <span className="text-2xl block mb-2">{s.icon}</span>
                <p className="text-sm font-black text-gray-800">{s.name}</p>
                <p className="text-[11px] text-gray-500 mt-1 leading-tight">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture */}
        <section className="bg-gradient-to-br from-[#0a2a4a] to-[#1F5C99] rounded-3xl p-8 text-white">
          <h3 className="text-2xl font-black mb-6 text-center">Stack technologique</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { tech: "mBERT", role: "NLP bilingue", detail: "80% précision · 8 intentions" },
              { tech: "Mistral", role: "LLM génératif", detail: "Réponses naturelles FR/WO" },
              { tech: "MCP", role: "Protocole IA", detail: "4 serveurs connectés" },
              { tech: "Whisper WO", role: "Vocal Wolof", detail: "90.2% précision (Mbaye 2024)" },
              { tech: "Next.js 15", role: "Frontend", detail: "SSR · 4 interfaces" },
              { tech: "FastAPI", role: "Backend NLP", detail: "Python · PyTorch" },
              { tech: "PostgreSQL 14", role: "Base de données", detail: "Prisma ORM · ACID" },
              { tech: "USSD *123#", role: "Sans internet", detail: "Tous téléphones" },
            ].map((t, i) => (
              <div key={i} className="bg-white/10 rounded-xl p-3 border border-white/15">
                <p className="font-black text-sm">{t.tech}</p>
                <p className="text-[10px] text-white/60 mt-0.5">{t.role}</p>
                <p className="text-[9px] text-white/40 mt-1">{t.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Équipe */}
        <section className="text-center">
          <h3 className="text-2xl font-black text-gray-800 mb-6">À propos du projet</h3>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-8 max-w-lg mx-auto">
            <div className="w-20 h-20 bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] rounded-2xl flex items-center justify-center mx-auto mb-4 text-white font-black text-2xl shadow-xl">AG</div>
            <h4 className="text-xl font-black text-gray-800">Adama GAYE</h4>
            <p className="text-sm text-gray-500 mt-1">Master 2 Intelligence Artificielle</p>
            <p className="text-sm text-[#1F5C99] font-semibold">Université de Thiès — 2025-2026</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {["NLP", "Wolof IA", "MCP Protocol", "e-Government", "mBERT"].map(tag => (
                <span key={tag} className="text-[10px] bg-white border border-blue-200 text-blue-700 px-2 py-1 rounded-full font-semibold">{tag}</span>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-blue-100">
              <p className="text-xs text-gray-400">Encadré par le Département Informatique</p>
              <p className="text-xs text-gray-400">Université de Thiès — Sénégal 🇸🇳</p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="text-center py-8">
          <Link href="/"
            className="inline-flex items-center gap-3 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white font-black px-10 py-4 rounded-2xl shadow-2xl hover:shadow-blue-200 hover:-translate-y-1 transition-all text-sm">
            💬 Accéder à SunuBot
          </Link>
          <p className="text-xs text-gray-400 mt-4">github.com/Adamswindy9898/sunubot-prototype</p>
        </section>

      </main>
    </div>
  );
}
