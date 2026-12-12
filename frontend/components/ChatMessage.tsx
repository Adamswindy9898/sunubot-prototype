"use client";

import { useState } from "react";
import { Bot, User, Clock, Zap, ThumbsUp, ThumbsDown, Copy, Check } from "lucide-react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  langue?: string;
  tools_used?: string[];
  timestamp: Date;
  darkMode?: boolean;
  confiance?: number;
  mode?: string;
  domaine?: string;
}

export default function ChatMessage({ role, content, langue, tools_used, timestamp, darkMode, confiance, mode, domaine }: ChatMessageProps) {
  const isUser = role === "user";
  const [reaction, setReaction] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReaction = async (type: "up" | "down") => {
    const newReaction = reaction === type ? null : type;
    setReaction(newReaction);
    try {
      await fetch("/api/satisfaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "reaction", reaction: newReaction, message: content.substring(0, 100) }),
      });
    } catch {}
  };

  const renderContent = (text: string) => {
    return text.split("\n").map((line, i) => {
      if (line.trim() === "---") {
        return <hr key={i} className={`my-2 ${isUser ? "border-white/20" : darkMode ? "border-white/10" : "border-gray-100"}`} />;
      }
      const parsed = line.replace(
        /\*\*(.*?)\*\*/g,
        (_, m) => `<strong class="${isUser ? "text-white font-bold" : darkMode ? "text-blue-300 font-semibold" : "text-[#1F5C99] font-semibold"}">${m}</strong>`
      );
      const isListItem = /^[-•]\s/.test(line.trim()) || /^\d+\.\s/.test(line.trim());
      if (line === "") return <div key={i} className="h-2" />;
      return (
        <p
          key={i}
          className={`leading-relaxed ${isListItem ? "pl-3" : ""} mb-0.5`}
          dangerouslySetInnerHTML={{ __html: parsed }}
        />
      );
    });
  };

  const langueLabel =
    langue === "wolof" ? "🗣️ Wolof" :
    langue === "mixte" ? "🔀 FR / Wolof" :
    "🇫🇷 Français";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} gap-2.5 group`} style={{ animation: "fadeIn 0.4s ease-out" }}>

      {!isUser && (
        <div className="shrink-0 w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center shadow-lg mt-1 ring-2 ring-white/80">
          <Bot className="w-5 h-5 text-white" />
        </div>
      )}

      <div className={`max-w-[78%] flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>

        {isUser && langue && (
          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border self-end ${darkMode ? "bg-blue-900/30 text-blue-300 border-blue-700/30" : "bg-blue-50 text-[#1F5C99] border-blue-100"}`}>
            {langueLabel}
          </span>
        )}

        <div className={`rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-gradient-to-br from-[#1F5C99] via-[#1a54a0] to-[#0f3d6e] text-white rounded-tr-sm shadow-lg"
            : darkMode
              ? "bg-[#252547] border border-white/10 text-gray-200 rounded-tl-sm shadow-md"
              : "bg-white border border-gray-100/80 text-gray-800 rounded-tl-sm shadow-md hover:shadow-lg transition-shadow duration-300"
        }`}>

          <div className="text-sm leading-relaxed">
            {renderContent(content)}
          </div>

          {!isUser && tools_used && tools_used.length > 0 && (
            <div className={`mt-3 pt-2.5 border-t ${darkMode ? "border-white/10" : "border-gray-100"}`}>
              <p className={`text-[9px] uppercase tracking-widest font-bold mb-1.5 flex items-center gap-1 ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
                <Zap className="w-2.5 h-2.5" /> Serveurs MCP consultés
              </p>
              <div className="flex flex-wrap gap-1">
                {tools_used.map((tool, i) => {
                  const TOOL_LABELS: Record<string, { label: string; icon: string }> = {
                    rechercher_citoyen: { label: "État Civil", icon: "📄" },
                    get_acte_naissance: { label: "Acte naissance", icon: "📋" },
                    inscrire_citoyen: { label: "Inscription", icon: "✍️" },
                    get_formulaire: { label: "Formulaire", icon: "📝" },
                    preremplir_formulaire: { label: "Pré-remplissage", icon: "🤖" },
                    inscrire_contribuable: { label: "DGID", icon: "🏛️" },
                    generer_ninea: { label: "NINEA", icon: "🔖" },
                    inscrire_cnss: { label: "CNSS", icon: "❤️" },
                    generer_numero_cnss: { label: "N° CNSS", icon: "🔢" },
                    inscrire_cmu: { label: "CMU", icon: "🏥" },
                    demande_bourse: { label: "Bourse", icon: "🎓" },
                    suivi_demande: { label: "Suivi", icon: "🔍" },
                    renouveler_cni: { label: "CNI/Passeport", icon: "🪪" },
                    verifier_identite: { label: "Vérif. identité", icon: "✅" },
                    verifier_situation_fiscale: { label: "Situation fiscale", icon: "💰" },
                    etat_civil_distance: { label: "Distance", icon: "🗺️" },
                    detecter_intention: { label: "NLP mBERT", icon: "🧠" },
                  };
                  const info = TOOL_LABELS[tool] || { label: tool.replace(/_/g, " "), icon: "⚡" };
                  return (
                    <span key={i} className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border flex items-center gap-1 ${darkMode ? "bg-blue-900/30 text-blue-300 border-blue-700/30" : "bg-blue-50 text-[#1F5C99] border-blue-100"}`}>
                      <span className="text-[9px]">{info.icon}</span> {info.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`flex items-center gap-1.5 mt-2 flex-wrap ${isUser ? "text-white/40" : darkMode ? "text-gray-600" : "text-gray-300"}`}>
            <Clock className="w-2.5 h-2.5" />
            <span className="text-[10px]">
              {timestamp.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
            {!isUser && mode && (
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono border ${darkMode ? "bg-emerald-900/30 text-emerald-300 border-emerald-700/30" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                {mode === "mbert+mistral" ? "mBERT+Mistral" : mode === "mistral" ? "Mistral" : mode === "mbert" ? "mBERT" : mode === "local_fallback" ? "Local" : mode}
              </span>
            )}
            {!isUser && confiance != null && confiance > 0 && (
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono border ${
                confiance >= 0.8
                  ? darkMode ? "bg-green-900/30 text-green-300 border-green-700/30" : "bg-green-50 text-green-700 border-green-200"
                  : confiance >= 0.5
                    ? darkMode ? "bg-yellow-900/30 text-yellow-300 border-yellow-700/30" : "bg-yellow-50 text-yellow-700 border-yellow-200"
                    : darkMode ? "bg-red-900/30 text-red-300 border-red-700/30" : "bg-red-50 text-red-700 border-red-200"
              }`}>
                {Math.round(confiance * 100)}%
              </span>
            )}
            {!isUser && domaine && domaine !== "general" && (
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono border ${darkMode ? "bg-purple-900/30 text-purple-300 border-purple-700/30" : "bg-purple-50 text-purple-700 border-purple-200"}`}>
                {domaine === "etat_civil" ? "Etat Civil" : domaine === "dgid" ? "DGID" : domaine === "cnss" ? "CNSS" : domaine}
              </span>
            )}
          </div>
        </div>

        {/* Actions : reactions + copier (bot messages only) */}
        {!isUser && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ml-1">
            <button
              onClick={() => handleReaction("up")}
              className={`p-1 rounded-md transition ${reaction === "up" ? "bg-green-100 text-green-600" : darkMode ? "hover:bg-white/10 text-gray-500" : "hover:bg-gray-100 text-gray-400"}`}
              aria-label="Bonne réponse"
              title="Bonne réponse"
            >
              <ThumbsUp className="w-3 h-3" />
            </button>
            <button
              onClick={() => handleReaction("down")}
              className={`p-1 rounded-md transition ${reaction === "down" ? "bg-red-100 text-red-600" : darkMode ? "hover:bg-white/10 text-gray-500" : "hover:bg-gray-100 text-gray-400"}`}
              aria-label="Mauvaise réponse"
              title="Mauvaise réponse"
            >
              <ThumbsDown className="w-3 h-3" />
            </button>
            <button
              onClick={handleCopy}
              className={`p-1 rounded-md transition ${copied ? "text-green-500" : darkMode ? "hover:bg-white/10 text-gray-500" : "hover:bg-gray-100 text-gray-400"}`}
              aria-label="Copier le message"
              title="Copier"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        )}
      </div>

      {isUser && (
        <div className="shrink-0 w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1a54a0] to-[#0f3d6e] flex items-center justify-center shadow-lg mt-1 ring-2 ring-white/80 relative">
          <span className="text-[11px] font-black text-white">CI</span>
          <span className="absolute -bottom-0.5 -right-0.5 text-[9px] bg-green-500 text-white rounded-full w-3.5 h-3.5 flex items-center justify-center font-black">✓</span>
        </div>
      )}
    </div>
  );
}
