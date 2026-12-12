"use client";

import { useState } from "react";
import { Bot, Clock, Zap, ThumbsUp, ThumbsDown, Copy, Check } from "lucide-react";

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
    const lines = text.split("\n");
    const elements: React.ReactNode[] = [];
    let i = 0;

    const parseLine = (line: string): string =>
      line
        .replace(/\*\*(.*?)\*\*/g, (_, m) => `<strong class="${isUser ? "text-white font-bold" : darkMode ? "text-blue-300 font-semibold" : "text-[#1F5C99] font-semibold"}">${m}</strong>`)
        .replace(/\*(.*?)\*/g, (_, m) => `<em>${m}</em>`)
        .replace(/`(.*?)`/g, (_, m) => `<code class="text-[10px] font-mono px-1 py-0.5 rounded ${isUser ? "bg-white/20" : darkMode ? "bg-white/10" : "bg-gray-100"}">${m}</code>`)
        .replace(/→/g, '<span class="text-[#1F5C99] font-semibold">→</span>');

    while (i < lines.length) {
      const line = lines[i];

      // Séparateur
      if (line.trim() === "---") {
        elements.push(<hr key={i} className={`my-2 ${isUser ? "border-white/20" : darkMode ? "border-white/10" : "border-gray-100"}`} />);
        i++; continue;
      }

      // Titre ## ou ###
      if (/^#{1,3}\s/.test(line)) {
        const level = (line.match(/^(#+)/)?.[1].length) || 1;
        const content = line.replace(/^#+\s/, "");
        elements.push(
          <p key={i} className={`font-black mb-1 mt-2 ${level === 1 ? "text-sm" : "text-xs"} ${isUser ? "text-white" : darkMode ? "text-blue-200" : "text-[#1F5C99]"}`}
            dangerouslySetInnerHTML={{ __html: parseLine(content) }} />
        );
        i++; continue;
      }

      // Tableau markdown (lignes qui commencent par |)
      if (line.trim().startsWith("|") && !line.trim().match(/^\|[-\s|]+\|$/)) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          if (!lines[i].trim().match(/^\|[-\s|]+\|$/)) {
            tableLines.push(lines[i]);
          }
          i++;
        }
        if (tableLines.length > 0) {
          const rows = tableLines.map(r => r.split("|").filter(c => c.trim() !== "").map(c => c.trim()));
          elements.push(
            <div key={`table-${i}`} className={`overflow-x-auto my-2 rounded-lg border ${darkMode ? "border-white/10" : "border-gray-200"}`}>
              <table className="w-full text-[11px]">
                {rows.length > 1 && (
                  <thead>
                    <tr className={`${isUser ? "bg-white/15" : darkMode ? "bg-white/5" : "bg-blue-50"}`}>
                      {rows[0].map((cell, ci) => (
                        <th key={ci} className={`px-3 py-1.5 text-left font-bold ${isUser ? "text-white/80" : darkMode ? "text-blue-200" : "text-[#1F5C99]"}`}
                          dangerouslySetInnerHTML={{ __html: parseLine(cell) }} />
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rows.slice(1).map((row, ri) => (
                    <tr key={ri} className={`border-t ${darkMode ? "border-white/5" : "border-gray-100"} ${ri % 2 === 0 ? "" : darkMode ? "bg-white/3" : "bg-gray-50/50"}`}>
                      {row.map((cell, ci) => (
                        <td key={ci} className={`px-3 py-1.5 ${isUser ? "text-white/80" : darkMode ? "text-gray-300" : "text-gray-700"}`}
                          dangerouslySetInnerHTML={{ __html: parseLine(cell) }} />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        continue;
      }

      // Liste numérotée (1. 2. etc)
      if (/^\d+\.\s/.test(line.trim())) {
        const num = line.trim().match(/^(\d+)\./)?.[1];
        const content = line.trim().replace(/^\d+\.\s/, "");
        elements.push(
          <div key={i} className="flex items-start gap-2 mb-1 pl-1">
            <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black mt-0.5 ${isUser ? "bg-white/25 text-white" : darkMode ? "bg-blue-900/50 text-blue-300" : "bg-[#1F5C99] text-white"}`}>{num}</span>
            <p className={`text-sm leading-relaxed flex-1 ${isUser ? "text-white" : darkMode ? "text-gray-200" : "text-gray-800"}`}
              dangerouslySetInnerHTML={{ __html: parseLine(content) }} />
          </div>
        );
        i++; continue;
      }

      // Liste à puces (- • →)
      if (/^[-•→]\s/.test(line.trim())) {
        const content = line.trim().replace(/^[-•→]\s/, "");
        elements.push(
          <div key={i} className="flex items-start gap-2 mb-0.5 pl-1">
            <span className={`shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full ${isUser ? "bg-white/50" : darkMode ? "bg-blue-400" : "bg-[#1F5C99]"}`} />
            <p className={`text-sm leading-relaxed flex-1 ${isUser ? "text-white" : darkMode ? "text-gray-200" : "text-gray-800"}`}
              dangerouslySetInnerHTML={{ __html: parseLine(content) }} />
          </div>
        );
        i++; continue;
      }

      // Ligne vide
      if (line.trim() === "") {
        elements.push(<div key={i} className="h-1.5" />);
        i++; continue;
      }

      // Texte normal
      elements.push(
        <p key={i} className={`text-sm leading-relaxed mb-0.5 ${isUser ? "text-white" : darkMode ? "text-gray-200" : "text-gray-800"}`}
          dangerouslySetInnerHTML={{ __html: parseLine(line) }} />
      );
      i++;
    }
    return elements;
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
