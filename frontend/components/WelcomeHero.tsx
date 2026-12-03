"use client";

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

export default function WelcomeHero({ uiLang, t, sendMessage }: WelcomeHeroProps) {
  return (
    <div className="w-full max-w-3xl mx-auto space-y-5 animate-[fadeIn_0.6s_ease-out]">
      {/* Hero Card */}
      <div className="relative bg-gradient-to-br from-[#0a2a4a] via-[#1F5C99] to-[#2d7cc9] rounded-3xl p-6 md:p-8 text-white shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
        <div className="relative">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shadow-xl">
              <span className="text-2xl font-black bg-gradient-to-br from-white to-blue-200 bg-clip-text text-transparent">SB</span>
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tight">{t.welcome}</h2>
              <p className="text-sm text-white/70 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <p className="text-sm text-white/80 leading-relaxed max-w-lg mb-5">
            {uiLang === "wo"
              ? "Plateforme bii day la dimbalé ci demarches administratives yi, ci Wolof walla ci Français."
              : "Plateforme intelligente de services administratifs pour les citoyens sénégalais. Inscrivez-vous, demandez vos documents ou consultez votre dossier."}
          </p>
          <div className="grid grid-cols-4 gap-3">
            {[
              { value: "4", label: "Serveurs MCP", icon: "🔗" },
              { value: "2", label: "Langues", icon: "🌍" },
              { value: "8+", label: "Services", icon: "⚡" },
              { value: "24/7", label: "Disponible", icon: "🕐" },
            ].map((stat, i) => (
              <div key={i} className="text-center bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                <span className="text-lg block mb-0.5">{stat.icon}</span>
                <p className="text-xl font-black">{stat.value}</p>
                <p className="text-[9px] text-white/60 uppercase tracking-wider font-semibold">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div>
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
          <span className="w-6 h-0.5 bg-[#1F5C99] rounded-full" />
          {uiLang === "wo" ? "Lan ngay soxla ?" : "Que souhaitez-vous faire ?"}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[
            {
              icon: "📄", label: uiLang === "wo" ? "Bind" : "S'inscrire",
              desc: uiLang === "wo" ? "État civil, DGID, CNSS" : "État civil, DGID, CNSS",
              message: uiLang === "wo" ? "Dama begg bind" : "Je veux m'inscrire",
              gradient: "from-blue-500 to-blue-700", ring: "ring-blue-200",
            },
            {
              icon: "📋", label: uiLang === "wo" ? "Laaj kart" : "Demander un document",
              desc: uiLang === "wo" ? "Acte naissance, mariage..." : "Acte naissance, mariage...",
              message: uiLang === "wo" ? "Dama begg sama kart becceg" : "Je veux mon acte de naissance",
              gradient: "from-emerald-500 to-emerald-700", ring: "ring-emerald-200",
            },
            {
              icon: "🏛️", label: uiLang === "wo" ? "DGID / Wàll" : "Impôts / DGID",
              desc: uiLang === "wo" ? "TVA, patente, NINEA" : "TVA, patente, NINEA",
              message: uiLang === "wo" ? "Lan laa man a def ci DGID?" : "Afficher les options de la DGID",
              gradient: "from-amber-500 to-orange-600", ring: "ring-amber-200",
            },
            {
              icon: "❤️", label: uiLang === "wo" ? "CNSS / CMU" : "CNSS / Santé",
              desc: uiLang === "wo" ? "Allocations, retraite" : "Allocations, retraite",
              message: uiLang === "wo" ? "Dama begg bind ci CNSS" : "Je veux m'inscrire à la CNSS",
              gradient: "from-rose-500 to-red-600", ring: "ring-rose-200",
            },
            {
              icon: "🎓", label: uiLang === "wo" ? "Bourse njang" : "Bourse d'études",
              desc: uiLang === "wo" ? "Université, formation" : "Université, formation",
              message: uiLang === "wo" ? "Dama bëgg bourse njang" : "Je veux demander une bourse d'études",
              gradient: "from-violet-500 to-purple-700", ring: "ring-violet-200",
            },
            {
              icon: "🔍", label: uiLang === "wo" ? "Seetal dossier" : "Consulter dossier",
              desc: uiLang === "wo" ? "NINEA, CNSS, suivi" : "NINEA, CNSS, suivi",
              message: uiLang === "wo" ? "Dama begg seetal sama informations" : "Je veux consulter mon dossier",
              gradient: "from-cyan-500 to-teal-600", ring: "ring-cyan-200",
            },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => sendMessage(item.message)}
              className={`group relative bg-gradient-to-br ${item.gradient} rounded-2xl p-4 text-white text-left transition-all duration-300 shadow-lg hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02] ring-1 ${item.ring} ring-opacity-0 hover:ring-opacity-50`}
            >
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 rounded-2xl transition-all duration-300" />
              <div className="relative">
                <span className="text-2xl block mb-2">{item.icon}</span>
                <p className="text-sm font-bold leading-tight">{item.label}</p>
                <p className="text-[10px] text-white/70 mt-1 leading-tight">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tech Stack Bar */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/60 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {[
            { label: "mBERT", desc: "NLP", color: "text-blue-700 bg-blue-50 border-blue-200" },
            { label: "Mistral", desc: "LLM", color: "text-amber-700 bg-amber-50 border-amber-200" },
            { label: "MCP", desc: "Protocol", color: "text-purple-700 bg-purple-50 border-purple-200" },
            { label: "Wolof", desc: "Bilingue", color: "text-green-700 bg-green-50 border-green-200" },
            { label: "FastAPI", desc: "Backend", color: "text-teal-700 bg-teal-50 border-teal-200" },
            { label: "Next.js", desc: "Frontend", color: "text-gray-700 bg-gray-50 border-gray-200" },
          ].map((tech, i) => (
            <span key={i} className={`${tech.color} text-[10px] font-bold px-3 py-1.5 rounded-full border flex items-center gap-1.5`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50" />
              {tech.label}
              <span className="font-normal opacity-60">· {tech.desc}</span>
            </span>
          ))}
        </div>
        <p className="text-center text-[10px] text-gray-400 mt-2 italic">{t.hint}</p>
      </div>
    </div>
  );
}
