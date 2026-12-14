"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ArchitecturePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-5 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')" }} />
        <div className="max-w-6xl mx-auto relative flex items-center gap-4">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-xl transition"><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex items-center gap-3">
            <svg width="36" height="24" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="10" height="20" fill="#009A44" />
              <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
              <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
              <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
            </svg>
            <div>
              <h1 className="font-black text-lg">Architecture SunuBot</h1>
              <p className="text-white/60 text-xs">Schéma technique complet — Mémoire M2 IA</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">

        {/* Titre */}
        <div className="text-center">
          <h2 className="text-2xl font-black text-gray-800">Architecture Globale du Système</h2>
          <p className="text-gray-500 text-sm mt-1">Développement d&apos;un chatbot multilingue FR/Wolof avec MCP pour les services administratifs sénégalais</p>
        </div>

        {/* Diagramme principal */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-lg p-6 overflow-x-auto">
          <svg viewBox="0 0 900 620" className="w-full" xmlns="http://www.w3.org/2000/svg" fontFamily="Arial, sans-serif">

            {/* ── COUCHE CITOYENS ── */}
            <rect x="10" y="10" width="880" height="80" rx="12" fill="#f0f7ff" stroke="#bfdbfe" strokeWidth="1.5" />
            <text x="450" y="32" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1e40af">COUCHE PRÉSENTATION — Interfaces citoyens</text>

            {/* Web */}
            <rect x="30" y="45" width="130" height="35" rx="8" fill="#1F5C99" />
            <text x="95" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">🖥️ Interface Web</text>
            <text x="95" y="71" textAnchor="middle" fontSize="8" fill="#bfdbfe">Next.js 15 · :4000</text>

            <rect x="180" y="45" width="130" height="35" rx="8" fill="#075e54" />
            <text x="245" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">📱 Mobile App</text>
            <text x="245" y="71" textAnchor="middle" fontSize="8" fill="#86efac">WhatsApp-style</text>

            <rect x="330" y="45" width="130" height="35" rx="8" fill="#25D366" />
            <text x="395" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">💬 WhatsApp</text>
            <text x="395" y="71" textAnchor="middle" fontSize="8" fill="#dcfce7">Business API</text>

            <rect x="480" y="45" width="130" height="35" rx="8" fill="#6b21a8" />
            <text x="545" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">📟 USSD *123#</text>
            <text x="545" y="71" textAnchor="middle" fontSize="8" fill="#e9d5ff">Tous téléphones</text>

            <rect x="630" y="45" width="130" height="35" rx="8" fill="#dc2626" />
            <text x="695" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">🎙️ Vocal Wolof</text>
            <text x="695" y="71" textAnchor="middle" fontSize="8" fill="#fecaca">Whisper WO</text>

            <rect x="780" y="45" width="110" height="35" rx="8" fill="#0369a1" />
            <text x="835" y="58" textAnchor="middle" fontSize="9" fontWeight="bold" fill="white">📄 PDF Récépissé</text>
            <text x="835" y="71" textAnchor="middle" fontSize="8" fill="#bae6fd">+ QR Code</text>

            {/* Flèches vers API */}
            {[95, 245, 395, 545, 695, 835].map((x, i) => (
              <line key={i} x1={x} y1="93" x2={x} y2="118" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" strokeDasharray="4,2" />
            ))}

            {/* ── COUCHE API NEXT.JS ── */}
            <rect x="10" y="120" width="880" height="70" rx="12" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.5" />
            <text x="450" y="142" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#92400e">COUCHE API — Next.js Route Handlers</text>
            <text x="450" y="158" textAnchor="middle" fontSize="8.5" fill="#78350f">/api/chat · /api/formulaire · /api/admin · /api/auth · /api/notifications · /api/stats · /api/health</text>
            <text x="450" y="175" textAnchor="middle" fontSize="8" fill="#b45309">JWT Auth · Rate Limiting (30 req/60s) · XSS Sanitization · CORS · Audit Logs</text>

            {/* Flèches vers NLP et DB */}
            <line x1="300" y1="193" x2="230" y2="228" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <line x1="450" y1="193" x2="450" y2="228" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <line x1="600" y1="193" x2="670" y2="228" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />

            {/* ── COUCHE SERVICES ── */}
            {/* Backend NLP */}
            <rect x="10" y="230" width="260" height="130" rx="12" fill="#f0fdf4" stroke="#86efac" strokeWidth="1.5" />
            <text x="140" y="252" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#166534">🧠 Backend NLP — FastAPI :8000</text>
            {[
              ["1. corriger_texte()", "Correction fautes FR/Wolof"],
              ["2. normaliser_wolof()", "Standardisation dialectale"],
              ["3. detect_language()", "Détection FR / Wolof auto"],
              ["4. TF-IDF fallback", "Classifieur léger"],
              ["5. mBERT fine-tuné", "80% · 8 classes"],
              ["6. Mistral LLM", "Génération réponse"],
            ].map(([step, desc], i) => (
              <g key={i}>
                <text x="25" y={272 + i * 15} fontSize="8.5" fontWeight="bold" fill="#15803d">{step}</text>
                <text x="145" y={272 + i * 15} fontSize="8" fill="#4b5563">{desc}</text>
              </g>
            ))}

            {/* Base de données */}
            <rect x="290" y="230" width="320" height="130" rx="12" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1.5" />
            <text x="450" y="252" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1e40af">🗄️ PostgreSQL 14 — :5433 (Prisma ORM)</text>
            {[
              ["Compte", "email · tel · passwordHash (bcrypt)"],
              ["Demande", "reference DEM-XXXX · statut · details JSON"],
              ["Citoyen", "nom · prénom · date/lieu naissance"],
              ["Conversation", "message · langue · intent · domaine"],
              ["Satisfaction", "NPS · MOS · commentaire"],
              ["ServiceRecord", "NINEA · CNSS · CMU · Bourse"],
            ].map(([table, fields], i) => (
              <g key={i}>
                <text x="305" y={272 + i * 15} fontSize="8.5" fontWeight="bold" fill="#1d4ed8">{table}</text>
                <text x="370" y={272 + i * 15} fontSize="8" fill="#4b5563">{fields}</text>
              </g>
            ))}

            {/* Notifications */}
            <rect x="630" y="230" width="260" height="130" rx="12" fill="#fdf4ff" stroke="#d8b4fe" strokeWidth="1.5" />
            <text x="760" y="252" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#6b21a8">📨 Système Notifications</text>
            {[
              ["📧 Email", "Gmail SMTP · HTML template"],
              ["📱 WhatsApp", "Meta Cloud API / CallMeBot"],
              ["🔔 Confirmation", "Dès soumission formulaire"],
              ["✅ Validation", "Dès admin valide dossier"],
              ["📋 Template", "confirmation_demande"],
              ["📋 Template", "document_pret"],
            ].map(([icon, desc], i) => (
              <g key={i}>
                <text x="645" y={272 + i * 15} fontSize="8.5" fontWeight="bold" fill="#7c3aed">{icon}</text>
                <text x="700" y={272 + i * 15} fontSize="8" fill="#4b5563">{desc}</text>
              </g>
            ))}

            {/* Flèches vers MCP */}
            <line x1="140" y1="363" x2="140" y2="398" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <line x1="450" y1="363" x2="450" y2="398" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />

            {/* ── COUCHE MCP ── */}
            <rect x="10" y="400" width="880" height="110" rx="12" fill="#fff7ed" stroke="#fed7aa" strokeWidth="1.5" />
            <text x="450" y="422" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#c2410c">COUCHE MCP — Model Context Protocol (Anthropic 2024)</text>
            <text x="450" y="438" textAnchor="middle" fontSize="8" fill="#9a3412">4 serveurs MCP exposent les données institutionnelles via Resources et Tools sécurisés — le LLM les interroge sans accès direct à la BDD</text>

            {/* 4 MCP Servers */}
            {[
              { x: 30, color: "#1F5C99", bg: "#dbeafe", name: "MCP État Civil", tools: ["get_acte_naissance", "rechercher_citoyen", "inscrire_citoyen", "get_formulaire"] },
              { x: 250, color: "#d97706", bg: "#fef3c7", name: "MCP DGID", tools: ["get_tax_status", "check_declaration", "get_tax_office_location", "generer_ninea"] },
              { x: 470, color: "#059669", bg: "#d1fae5", name: "MCP Wolof NLP", tools: ["mcp_tokeniser_wolof", "mcp_normaliser_wolof", "mcp_traduire_wolof", "detecter-langue"] },
              { x: 690, color: "#7c3aed", bg: "#ede9fe", name: "MCP Formulaires", tools: ["preremplir_formulaire", "soumettre_demande", "get_suivi", "get_pdf_receipt"] },
            ].map((srv, i) => (
              <g key={i}>
                <rect x={srv.x} y="448" width="210" height="55" rx="8" fill={srv.bg} stroke={srv.color} strokeWidth="1" />
                <text x={srv.x + 105} y="463" textAnchor="middle" fontSize="9" fontWeight="bold" fill={srv.color}>{srv.name}</text>
                {srv.tools.map((tool, j) => (
                  <text key={j} x={srv.x + 10} y={476 + j * 8} fontSize="7" fill="#374151" fontFamily="monospace">• {tool}</text>
                ))}
              </g>
            ))}

            {/* ── ADMIN ── */}
            <rect x="10" y="530" width="880" height="80" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
            <text x="450" y="550" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#374151">COUCHE ADMINISTRATION — Multi-niveaux</text>

            {[
              { x: 30, label: "🌍 Super Admin", sub: "Tout le Sénégal" },
              { x: 230, label: "🗺️ Admin Région", sub: "14 régions (DGID/CNSS/CMU)" },
              { x: 430, label: "🏛️ Admin Communal", sub: "550 communes (État Civil)" },
              { x: 630, label: "🎓 Admin National", sub: "CROUS (Bourses)" },
              { x: 780, label: "📊 Statistiques", sub: "NPS/MOS/Métriques NLP" },
            ].map((a, i) => (
              <g key={i}>
                <rect x={a.x} y="560" width="185" height="40" rx="6" fill="white" stroke="#e2e8f0" strokeWidth="1" />
                <text x={a.x + 92} y="576" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#374151">{a.label}</text>
                <text x={a.x + 92} y="591" textAnchor="middle" fontSize="7.5" fill="#6b7280">{a.sub}</text>
              </g>
            ))}

            {/* Marker flèche */}
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#94a3b8" />
              </marker>
            </defs>

            {/* Légende */}
            <text x="450" y="618" textAnchor="middle" fontSize="8" fill="#9ca3af">
              SunuBot v2.0 — Mémoire M2 IA — Université de Thiès — Adama GAYE — 2026
            </text>
          </svg>
        </div>

        {/* Légende détaillée */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { color: "bg-blue-100 border-blue-300", icon: "🖥️", label: "Interfaces", desc: "Web, Mobile, WhatsApp, USSD, Vocal" },
            { color: "bg-yellow-100 border-yellow-300", icon: "⚡", label: "API Next.js", desc: "JWT, Rate Limit, XSS, CORS" },
            { color: "bg-green-100 border-green-300", icon: "🧠", label: "Pipeline NLP", desc: "mBERT 80% + Mistral + Whisper" },
            { color: "bg-orange-100 border-orange-300", icon: "🔗", label: "MCP Servers", desc: "4 serveurs sécurisés" },
          ].map((l, i) => (
            <div key={i} className={`rounded-xl border p-3 ${l.color}`}>
              <span className="text-xl block mb-1">{l.icon}</span>
              <p className="text-xs font-black text-gray-800">{l.label}</p>
              <p className="text-[10px] text-gray-600 mt-0.5">{l.desc}</p>
            </div>
          ))}
        </div>

        {/* Lien */}
        <div className="text-center">
          <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-[#1F5C99] hover:underline font-semibold">
            Voir les métriques détaillées dans l&apos;Admin →
          </Link>
        </div>
      </main>
    </div>
  );
}
