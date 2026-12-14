"use client";

import type { ComponentType } from "react";

interface McpServer {
  name: string;
  color: string;
  status: string;
}

interface ServiceShortcut {
  label: string;
  message: string;
}

interface ServiceItem {
  icon: ComponentType<{ className?: string }>;
  label_fr: string;
  label_wo: string;
  shortcuts_fr: ServiceShortcut[];
  shortcuts_wo: ServiceShortcut[];
}

interface SidebarMessage {
  component?: string;
  componentData?: Record<string, unknown>;
}

interface SidebarProps {
  darkMode: boolean;
  uiLang: "fr" | "wo";
  setShowMap: (v: boolean) => void;
  sendMessage: (msg: string) => void;
  messages: SidebarMessage[];
  services: ServiceItem[];
}

const MCP_SERVERS: McpServer[] = [
  { name: "Etat Civil", color: "bg-blue-500", status: "En ligne" },
  { name: "DGID", color: "bg-amber-500", status: "En ligne" },
  { name: "Wolof NLP", color: "bg-purple-500", status: "En ligne" },
  { name: "Formulaires", color: "bg-orange-500", status: "En ligne" },
];

export default function Sidebar({ darkMode, uiLang, setShowMap, sendMessage, messages, services }: SidebarProps) {
  return (
    <aside className={`w-[260px] ${darkMode ? "bg-[#1e1e36] border-r border-white/10" : "bg-gradient-to-b from-white to-slate-50/50 border-r border-gray-200/80"} flex-shrink-0 overflow-y-auto hidden md:flex flex-col`}>
      {/* Sidebar Header */}
      <div className={`p-4 border-b ${darkMode ? "border-white/10" : "border-gray-100"}`}>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center">
            <span className="text-[8px] font-black text-white">MCP</span>
          </div>
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">
              {uiLang === "wo" ? "Serveurs MCP yi" : "Serveurs MCP"}
            </p>
            <p className="text-[9px] text-green-500 font-medium">4/4 en ligne</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {MCP_SERVERS.map((srv, i) => (
            <div key={i} className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border ${darkMode ? "border-white/10 bg-white/5" : "border-gray-100 bg-white"} hover:border-green-200 hover:shadow-sm transition-all duration-200`}>
              <span className={`w-2 h-2 rounded-full ${srv.color} animate-pulse`} />
              <span className="text-[10px] font-semibold text-gray-700 truncate">{srv.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bouton carte géo */}
      <div className="px-4 py-3 border-b border-gray-100">
        <button
          onClick={() => setShowMap(true)}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/60 hover:border-emerald-300 hover:shadow-md transition-all text-left group"
        >
          <span className="text-lg group-hover:scale-110 transition-transform">🗺️</span>
          <div>
            <p className="text-[11px] font-bold text-emerald-800">
              {uiLang === "wo" ? "Carte yi" : "Carte des services"}
            </p>
            <p className="text-[9px] text-emerald-600">
              {uiLang === "wo" ? "Mairies, CNSS, Impôts..." : "Mairies, CNSS, Impôts..."}
            </p>
          </div>
        </button>
      </div>

      {/* Raccourcis services */}
      <div className="p-3 border-b border-gray-100 flex-1 overflow-y-auto">
        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-2">
          {uiLang === "wo" ? "Ndimbal yu gaw" : "Actions rapides"}
        </p>
        {services.map((service, i) => {
          const shortcuts = uiLang === "wo" ? service.shortcuts_wo : service.shortcuts_fr;
          const label = uiLang === "wo" ? service.label_wo : service.label_fr;
          return (
            <div key={i} className="mb-2">
              <p className="text-[10px] text-gray-500 font-semibold mb-1 flex items-center gap-1">
                <service.icon className="w-3 h-3" />
                {label}
              </p>
              {shortcuts.map((s, j) => (
                <button
                  key={j}
                  onClick={() => sendMessage(s.message)}
                  className="block w-full text-left px-2.5 py-1.5 text-[11px] text-gray-600 border border-gray-100 rounded-md mb-1 hover:bg-blue-50 hover:text-[#1F5C99] hover:border-blue-200 hover:translate-x-0.5 transition-all"
                >
                  {s.label}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {/* Mes demandes */}
      <div className="p-3">
        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-2">
          {uiLang === "wo" ? "Sama demandes yi" : "Mes demandes"}
        </p>
        {messages.filter(m => m.component === "submission_result").length === 0 ? (
          <p className="text-[10px] text-gray-300 italic">
            {uiLang === "wo" ? "Demande amul" : "Aucune demande"}
          </p>
        ) : (
          messages.filter(m => m.component === "submission_result").map((m, i) => (
            <div key={i} className="px-2 py-1.5 border border-gray-100 rounded-md mb-1 cursor-pointer hover:bg-green-50 hover:border-green-200 transition">
              <p className="text-[9px] font-mono text-[#1F5C99] font-semibold">{(m.componentData?.numero_suivi as string) || "DEM-..."}</p>
              <p className="text-[10px] text-green-600">
                {uiLang === "wo" ? "Bind na" : "Enregistree"}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Liens rapides */}
      <div className="px-4 py-3 border-t border-gray-100 mt-auto">
        <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-2">Navigation</p>
        <div className="space-y-1">
          {[
            { href: "/mon-espace", icon: "👤", label: uiLang === "wo" ? "Sama Espace" : "Mon Espace" },
            { href: "/suivi", icon: "🔍", label: uiLang === "wo" ? "Topp demande" : "Suivi demande" },
            { href: "/ussd", icon: "📟", label: uiLang === "wo" ? "USSD *123#" : "USSD *123#" },
            { href: "/status", icon: "📊", label: uiLang === "wo" ? "Statut" : "Statut services" },
            { href: "/api-docs", icon: "📚", label: "Documentation API" },
            { href: "/aide", icon: "❓", label: uiLang === "wo" ? "Ndimbal" : "Aide & FAQ" },
            { href: "/admin", icon: "🔒", label: "Administration" },
          ].map((link) => (
            <a key={link.href} href={link.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] text-gray-500 hover:bg-blue-50 hover:text-[#1F5C99] transition-all duration-200 group">
              <span className="group-hover:scale-110 transition-transform">{link.icon}</span>
              <span className="font-medium">{link.label}</span>
            </a>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100 text-center">
          <p className="text-[9px] text-gray-300 font-semibold">SunuBot v2.0</p>
          <p className="text-[8px] text-gray-300">M2 IA — Université de Thiès</p>
        </div>
      </div>
    </aside>
  );
}
