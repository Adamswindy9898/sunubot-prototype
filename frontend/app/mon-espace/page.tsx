"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Phone, FileText, Clock, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

interface DemandeInfo {
  numero_suivi: string;
  nom: string;
  prenom: string;
  type_document: string;
  statut: string;
  statut_label: string;
  date_soumission: string;
  date_prevue: string;
  lieu_retrait: string;
}

const STATUT_STYLE: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  soumise:       { color: "bg-blue-50 border-blue-200 text-blue-700",    icon: <Clock className="w-4 h-4" />,        label: "En attente" },
  en_traitement: { color: "bg-amber-50 border-amber-200 text-amber-700", icon: <RefreshCw className="w-4 h-4 animate-spin" />, label: "En cours" },
  prete:         { color: "bg-green-50 border-green-200 text-green-700", icon: <CheckCircle className="w-4 h-4" />,  label: "Prête à retirer ✅" },
  retiree:       { color: "bg-gray-50 border-gray-200 text-gray-500",    icon: <CheckCircle className="w-4 h-4" />,  label: "Retirée" },
};

export default function MonEspacePage() {
  const [telephone, setTelephone] = useState("");
  const [demandes, setDemandes] = useState<DemandeInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const rechercher = async () => {
    const tel = telephone.trim().replace(/\s/g, "");
    if (!tel) return;
    setLoading(true); setError(""); setDemandes([]);
    try {
      // Chercher toutes les demandes de ce numéro via l'API suivi
      const res = await fetch("/api/formulaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suivre", numero_suivi: tel }),
      });
      const data = await res.json();
      if (data.success && data.demande) {
        setDemandes([data.demande]);
      } else {
        setError("Aucune demande trouvée pour ce numéro. Vérifiez votre numéro de téléphone.");
      }
    } catch {
      setError("Erreur de connexion. Vérifiez votre connexion internet.");
    }
    setLoading(false);
    setSearched(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-5 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ backgroundImage: "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')" }} />
        <div className="max-w-2xl mx-auto relative flex items-center gap-4">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-xl transition"><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex items-center gap-3">
            <svg width="36" height="24" viewBox="0 0 30 20" className="rounded-sm shadow" xmlns="http://www.w3.org/2000/svg">
              <rect x="0" y="0" width="10" height="20" fill="#009A44" />
              <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
              <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
              <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
            </svg>
            <div>
              <h1 className="font-black text-lg">Mon Espace</h1>
              <p className="text-white/60 text-xs">Suivez toutes vos demandes administratives</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Recherche par téléphone */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-lg p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] rounded-2xl flex items-center justify-center shadow-lg">
              <Phone className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="font-black text-gray-800">Accès par téléphone</h2>
              <p className="text-xs text-gray-500">Entrez votre numéro pour voir toutes vos demandes</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">+221</span>
              <input
                type="tel"
                value={telephone}
                onChange={e => setTelephone(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") rechercher(); }}
                placeholder="77 XXX XX XX"
                className="w-full pl-14 pr-4 py-3.5 border border-gray-200 rounded-2xl text-sm font-mono focus:outline-none focus:border-[#1F5C99] focus:ring-2 focus:ring-[#1F5C99]/15 transition bg-gray-50"
              />
            </div>
            <button onClick={rechercher} disabled={loading || !telephone.trim()}
              className="px-6 py-3.5 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] text-white rounded-2xl font-black text-sm shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-40 flex items-center gap-2">
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Chercher
            </button>
          </div>
          <p className="text-[10px] text-gray-400 mt-2 text-center">
            Pas besoin de compte — votre téléphone est votre identifiant
          </p>
        </div>

        {/* Erreur */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Résultats */}
        {demandes.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-black text-gray-800 text-sm uppercase tracking-wider">
              {demandes.length} demande{demandes.length > 1 ? "s" : ""} trouvée{demandes.length > 1 ? "s" : ""}
            </h3>
            {demandes.map((d, i) => {
              const style = STATUT_STYLE[d.statut] || STATUT_STYLE.soumise;
              return (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-lg transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                        <FileText className="w-5 h-5 text-[#1F5C99]" />
                      </div>
                      <div>
                        <p className="font-black text-gray-800 text-sm">{d.type_document?.replace(/_/g, " ")}</p>
                        <p className="text-[10px] font-mono text-[#1F5C99] font-bold">{d.numero_suivi}</p>
                      </div>
                    </div>
                    <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1.5 rounded-full border ${style.color}`}>
                      {style.icon} {style.label}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Déposée le</p>
                      <p className="text-xs font-semibold text-gray-700 mt-0.5">
                        {d.date_soumission ? new Date(d.date_soumission).toLocaleDateString("fr-FR", { day: "2-digit", month: "long" }) : "—"}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Retrait prévu</p>
                      <p className="text-xs font-semibold text-gray-700 mt-0.5">{d.lieu_retrait || "Guichet local"}</p>
                    </div>
                  </div>
                  {d.statut === "prete" && (
                    <div className="mt-3 bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                      <p className="text-xs text-green-700 font-semibold">
                        Votre document est prêt ! Présentez-vous avec le numéro <strong className="font-mono">{d.numero_suivi}</strong> et votre CNI.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {searched && demandes.length === 0 && !error && (
          <div className="text-center py-12 space-y-3">
            <div className="w-16 h-16 mx-auto bg-gray-100 rounded-3xl flex items-center justify-center">
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
            <p className="font-bold text-gray-600">Aucune demande trouvée</p>
            <p className="text-xs text-gray-400 max-w-xs mx-auto">Vérifiez votre numéro ou soumettez votre première demande</p>
            <Link href="/" className="inline-flex items-center gap-2 mt-2 bg-[#1F5C99] text-white text-sm font-bold px-6 py-3 rounded-xl shadow hover:shadow-lg transition">
              💬 Faire une demande
            </Link>
          </div>
        )}

        {!searched && (
          <div className="text-center py-8 space-y-4">
            <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
              {[
                { icon: "📋", label: "Acte naissance", desc: "200 FCFA" },
                { icon: "🏛️", label: "NINEA", desc: "Gratuit" },
                { icon: "❤️", label: "CNSS", desc: "Gratuit" },
                { icon: "🏥", label: "CMU", desc: "7 000F/an" },
                { icon: "🎓", label: "Bourse", desc: "50-70k/mois" },
                { icon: "🪪", label: "CNI", desc: "2 000F" },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-100 p-3 text-center hover:shadow-md transition cursor-pointer" onClick={() => window.location.href = "/"}>
                  <span className="text-xl block mb-1">{s.icon}</span>
                  <p className="text-[9px] font-bold text-gray-700">{s.label}</p>
                  <p className="text-[8px] text-gray-400">{s.desc}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">Entrez votre téléphone pour voir vos demandes</p>
          </div>
        )}

        <div className="text-center pt-4">
          <p className="text-[10px] text-gray-300">SunuBot v2.0 — République du Sénégal · Mémoire M2 IA · Université de Thiès</p>
        </div>
      </main>
    </div>
  );
}
