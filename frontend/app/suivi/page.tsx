"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Search, CheckCircle, AlertCircle, RefreshCw, MapPin, FileText } from "lucide-react";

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

const FLUX_STEPS = [
  {
    key: "soumise",
    num: 1,
    icon: "📝",
    labelFr: "Demande soumise",
    labelWo: "Demande yonnee na",
    descFr: "Votre dossier a été enregistré dans notre système",
    descWo: "Sa dossier dafay bind ci systèm bi",
    statuts: ["soumise", "en_traitement", "prete", "retiree"],
  },
  {
    key: "en_traitement",
    num: 2,
    icon: "⚙️",
    labelFr: "Vérification en cours",
    labelWo: "Ngi xool sa dossier",
    descFr: "Un agent vérifie vos pièces et traite votre dossier",
    descWo: "Agent bi ngi xoolëël sa papier yi",
    statuts: ["en_traitement", "prete", "retiree"],
  },
  {
    key: "prete",
    num: 3,
    icon: "📱",
    labelFr: "Notification envoyée",
    labelWo: "SMS/WhatsApp yonnee na",
    descFr: "Vous avez reçu un email et un message WhatsApp/SMS",
    descWo: "Email ak WhatsApp/SMS yonnee na ci yaw",
    statuts: ["prete", "retiree"],
  },
  {
    key: "retrait",
    num: 4,
    icon: "🏛️",
    labelFr: "Retrait physique",
    labelWo: "Jël sa document",
    descFr: "Présentez-vous au guichet avec votre numéro de suivi",
    descWo: "Kaay ak sa numéro ci guichet bi",
    statuts: ["retiree"],
  },
];

const STATUT_COLOR: Record<string, string> = {
  soumise:       "bg-blue-100 text-blue-700 border-blue-200",
  en_traitement: "bg-amber-100 text-amber-700 border-amber-200",
  prete:         "bg-green-100 text-green-700 border-green-200",
  retiree:       "bg-gray-100 text-gray-600 border-gray-200",
};

const STATUT_LABEL: Record<string, { fr: string; wo: string }> = {
  soumise:       { fr: "En attente de traitement", wo: "Ngi ëlëm traitement" },
  en_traitement: { fr: "En cours de traitement",   wo: "Ci kanam" },
  prete:         { fr: "Prêt à retirer ✅",        wo: "Jëkkël na — kaay jël" },
  retiree:       { fr: "Retiré",                   wo: "Jëlal na" },
};

export default function SuiviPage() {
  const searchParams = useSearchParams();
  const [numero, setNumero] = useState(searchParams.get("ref") || "");
  const [demande, setDemande] = useState<DemandeInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lang, setLang] = useState<"fr" | "wo">("fr");

  const isWo = lang === "wo";

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setNumero(ref.toUpperCase());
      setTimeout(() => rechercher(ref.toUpperCase()), 100);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rechercher = async (num?: string) => {
    const raw = (num || numero).trim();
    // Si c'est un numéro de téléphone → chercher par tel
    const isTel = /^(\+221|221)?[0-9]{9,}$/.test(raw.replace(/\s/g, ""));
    const ref = isTel ? raw.replace(/\s/g, "") : raw.toUpperCase();
    if (!ref) return;
    setLoading(true);
    setError("");
    setDemande(null);
    try {
      const res = await fetch("/api/formulaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suivre", numero_suivi: ref }),
      });
      const data = await res.json();
      if (data.success) {
        setDemande(data.demande);
      } else {
        setError(isWo
          ? "Demande bi giseñu. Xool sa numéro bi."
          : "Demande introuvable. Vérifiez votre numéro de suivi.");
      }
    } catch {
      setError(isWo ? "Problème connexion." : "Erreur de connexion au serveur.");
    }
    setLoading(false);
  };

  const isStepDone = (step: typeof FLUX_STEPS[0]) => {
    if (!demande) return false;
    const statut = demande.statut.toLowerCase();
    return step.statuts.includes(statut);
  };

  const isStepCurrent = (step: typeof FLUX_STEPS[0]) => {
    if (!demande) return false;
    const statut = demande.statut.toLowerCase();
    if (step.key === "soumise" && statut === "soumise") return true;
    if (step.key === "en_traitement" && statut === "en_traitement") return true;
    if (step.key === "prete" && statut === "prete") return true;
    if (step.key === "retrait" && statut === "retiree") return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0f4f8] via-white to-[#e8f0fe]">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] text-white px-6 py-6 relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        <div className="max-w-2xl mx-auto relative">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/" className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-black tracking-tight">
                {isWo ? "Topp sa demande" : "Suivi de demande"}
              </h1>
              <p className="text-white/60 text-sm mt-0.5">
                {isWo ? "Bind sa numéro ngir xam fan sa dossier nekk" : "Entrez votre numéro pour voir l'état de votre dossier"}
              </p>
            </div>
            <button onClick={() => setLang(lang === "fr" ? "wo" : "fr")}
              className="text-[11px] bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 rounded-xl font-semibold transition">
              {isWo ? "🇸🇳 Wolof" : "🇫🇷 Français"}
            </button>
          </div>

          {/* Champ de recherche */}
          <div className="flex gap-2">
            <input
              type="text"
              value={numero}
              onChange={(e) => setNumero(e.target.value.toUpperCase())}
              onKeyDown={(e) => { if (e.key === "Enter") rechercher(); }}
              placeholder={isWo ? "DEM-2024-001 walla 77 XXX XX XX" : "DEM-2024-001 ou votre téléphone"}
              className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-white/50 focus:bg-white/15 transition font-mono text-sm"
            />
            <button onClick={() => rechercher()} disabled={loading || !numero.trim()}
              className="px-5 py-3 bg-white text-[#1F5C99] rounded-xl font-black text-sm hover:bg-white/90 disabled:opacity-40 transition flex items-center gap-2 shadow-lg">
              {loading
                ? <RefreshCw className="w-4 h-4 animate-spin" />
                : <Search className="w-4 h-4" />}
              {isWo ? "Seetal" : "Chercher"}
            </button>
          </div>

          {/* Exemples rapides */}
          <div className="flex flex-wrap gap-2 mt-3">
            <p className="text-white/40 text-[11px] self-center">{isWo ? "Xam xam:" : "Exemples :"}</p>
            {["DEM-2024-001", "DEM-2024-002", "BRS-2024-001"].map((ex) => (
              <button key={ex} onClick={() => { setNumero(ex); rechercher(ex); }}
                className="text-[10px] font-mono bg-white/10 hover:bg-white/20 border border-white/20 px-2.5 py-1 rounded-lg transition text-white/70 hover:text-white">
                {ex}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Erreur */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 mb-6">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Résultat */}
        {demande && (
          <div className="space-y-5 animate-[fadeIn_0.4s_ease-out]">
            {/* Carte principale */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-[#0a2a4a] to-[#1F5C99] px-6 py-5 flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-[11px] uppercase tracking-widest font-bold">
                    {isWo ? "Numéro suivi" : "Numéro de suivi"}
                  </p>
                  <p className="text-white font-black text-2xl font-mono tracking-wider mt-0.5">
                    {demande.numero_suivi}
                  </p>
                </div>
                <span className={`text-[11px] font-bold px-3 py-1.5 rounded-xl border ${STATUT_COLOR[demande.statut.toLowerCase()] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                  {isWo
                    ? STATUT_LABEL[demande.statut.toLowerCase()]?.wo || demande.statut_label
                    : STATUT_LABEL[demande.statut.toLowerCase()]?.fr || demande.statut_label}
                </span>
              </div>

              <div className="p-6 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    {isWo ? "Citoyen" : "Demandeur"}
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {demande.prenom} {demande.nom}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    {isWo ? "Xam xam" : "Type de document"}
                  </p>
                  <p className="text-sm font-bold text-gray-800 capitalize">
                    {demande.type_document?.replace(/_/g, " ") || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    {isWo ? "Bés bu soumis" : "Date de soumission"}
                  </p>
                  <p className="text-sm font-semibold text-gray-700">
                    {demande.date_soumission
                      ? new Date(demande.date_soumission).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    {isWo ? "Bés bu jëkkël" : "Date prévue"}
                  </p>
                  <p className="text-sm font-semibold text-gray-700">
                    {demande.date_prevue
                      ? new Date(demande.date_prevue).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
                      : "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* 4 étapes du flux */}
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-5 h-0.5 bg-[#1F5C99] rounded-full" />
                {isWo ? "Flux sa demande" : "Avancement de votre dossier"}
              </h2>

              <div className="space-y-3">
                {FLUX_STEPS.map((step) => {
                  const done = isStepDone(step);
                  const current = isStepCurrent(step);

                  return (
                    <div key={step.key} className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                      done    ? "bg-green-50 border-green-200" :
                      current ? "bg-blue-50 border-blue-200 shadow-sm" :
                                "bg-gray-50/50 border-gray-100"
                    }`}>
                      {/* Numéro */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black shrink-0 mt-0.5 ${
                        done    ? "bg-green-600 text-white" :
                        current ? "bg-[#1F5C99] text-white animate-pulse" :
                                  "bg-gray-200 text-gray-400"
                      }`}>
                        {done ? <CheckCircle className="w-4 h-4" /> : step.num}
                      </div>

                      {/* Contenu */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base">{step.icon}</span>
                          <p className={`text-sm font-bold ${
                            done ? "text-green-700" : current ? "text-[#1F5C99]" : "text-gray-400"
                          }`}>
                            {isWo ? step.labelWo : step.labelFr}
                          </p>
                          {done && (
                            <span className="text-[9px] bg-green-100 text-green-700 border border-green-200 px-2 py-0.5 rounded-full font-bold ml-auto">
                              {isWo ? "Jot na ✓" : "Terminé ✓"}
                            </span>
                          )}
                          {current && !done && (
                            <span className="text-[9px] bg-blue-100 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-bold ml-auto animate-pulse">
                              {isWo ? "Ci kanam..." : "En cours..."}
                            </span>
                          )}
                        </div>
                        <p className={`text-xs mt-0.5 ${
                          done ? "text-green-600" : current ? "text-blue-600" : "text-gray-400"
                        }`}>
                          {isWo ? step.descWo : step.descFr}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Encadré retrait si prêt */}
            {(demande.statut.toLowerCase() === "prete" || demande.statut.toLowerCase() === "retiree") && (
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-green-600 rounded-xl flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-sm font-black text-green-800">
                    {isWo ? "🏛️ Kaay jël sa document !" : "🏛️ Votre document est prêt à retirer !"}
                  </h3>
                </div>
                <div className="space-y-2 ml-10">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">📍 {isWo ? "Ci" : "Lieu"} :</span> {demande.lieu_retrait || "Mairie / Centre de service — Thiès"}
                  </p>
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">🔑 {isWo ? "Numéro" : "Numéro"} :</span>{" "}
                    <span className="font-mono font-black text-green-700">{demande.numero_suivi}</span>
                  </p>
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">📋 {isWo ? "Apporté" : "À apporter"} :</span>{" "}
                    {isWo ? "CNI walla passeport" : "CNI ou passeport en cours de validité"}
                  </p>
                </div>
              </div>
            )}

            {/* Bouton rafraîchir */}
            <button onClick={() => rechercher()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-blue-50 hover:text-[#1F5C99] hover:border-blue-200 transition">
              <RefreshCw className="w-4 h-4" />
              {isWo ? "Rafraîchir" : "Rafraîchir le statut"}
            </button>
          </div>
        )}

        {/* État initial — pas encore de recherche */}
        {!demande && !error && !loading && (
          <div className="text-center py-12 space-y-4">
            <div className="w-20 h-20 mx-auto bg-gradient-to-br from-[#1F5C99]/10 to-blue-100 rounded-3xl flex items-center justify-center">
              <FileText className="w-9 h-9 text-[#1F5C99]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-700">
                {isWo ? "Bind sa numéro suivi" : "Entrez votre numéro de suivi"}
              </h2>
              <p className="text-sm text-gray-400 mt-1 max-w-xs mx-auto">
                {isWo
                  ? "Sa numéro bi dafa am ci email walla SMS bu am ko jotee"
                  : "Vous l'avez reçu par email et SMS/WhatsApp après votre demande"}
              </p>
            </div>
            <div className="flex items-center justify-center gap-4 pt-2">
              {[
                { icon: "📝", label: isWo ? "Demande" : "Format", val: "DEM-2024-XXX" },
                { icon: "🎓", label: "Bourse", val: "BRS-2024-XXX" },
                { icon: "🏥", label: "CNSS", val: "CSS-2024-XXX" },
              ].map((item) => (
                <div key={item.val} className="text-center">
                  <span className="text-xl block mb-1">{item.icon}</span>
                  <p className="text-[10px] text-gray-500">{item.label}</p>
                  <p className="text-[9px] font-mono text-gray-400">{item.val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-center pt-8">
          <p className="text-[10px] text-gray-300">
            SunuBot v2.0 — Mémoire M2 IA — Université de Thiès
          </p>
        </div>
      </main>
    </div>
  );
}
