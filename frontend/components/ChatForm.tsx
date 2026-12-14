"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Send, CheckCircle, Search, Upload, Clock, Download, RefreshCw } from "lucide-react";
import LogoSenegal from "@/components/LogoSenegal";

interface FormField {
  id: string;
  label: string;
  label_wolof?: string;
  type: "text" | "date" | "select" | "tel" | "email" | "number" | "file";
  required: boolean;
  placeholder?: string;
  options?: string[];
  value?: string;
  accepte?: string;
}

export interface DocumentGuideInfo {
  titre: string;
  titre_wolof?: string;
  utilite: string[];
  utilite_wolof?: string[];
  delai: string;
  cout: string;
  etapes: Array<{ numero: number; titre: string; description: string }>;
  pieces_requises: Array<{ nom: string; nom_wolof?: string; obligatoire: boolean }>;
}

interface ChatFormProps {
  titre: string;
  titre_wolof?: string;
  fields: FormField[];
  onSubmit: (data: Record<string, string>) => void;
  isSubmitting?: boolean;
  langue?: string;
  guide?: DocumentGuideInfo;
  frais?: string;
  mode_paiement?: string;
}

// ─── Composant paiement Mobile Money ────────────────────────────────────────
const PAYMENT_MODES = [
  { id: "wave",          label: "Wave",         icon: "🌊", color: "border-blue-400 bg-blue-50",   textColor: "text-blue-700",   instruction: "Ouvrez Wave → Payer → tapez le numéro marchand" },
  { id: "orange_money",  label: "Orange Money", icon: "🟠", color: "border-orange-400 bg-orange-50", textColor: "text-orange-700", instruction: "Composez *144# → Paiement Marchand" },
  { id: "free_money",    label: "Free Money",   icon: "🟢", color: "border-green-400 bg-green-50", textColor: "text-green-700",  instruction: "Composez *555# → Paiement" },
  { id: "especes",       label: "Au guichet",   icon: "🏦", color: "border-gray-400 bg-gray-50",   textColor: "text-gray-700",   instruction: "Paiement en espèces lors du retrait" },
];

function PaymentStep({
  montant, isWolof, onRefChange, selectedMode, onModeChange,
}: {
  montant: string;
  isWolof: boolean;
  onRefChange: (ref: string) => void;
  selectedMode: string;
  onModeChange: (mode: string) => void;
}) {
  const selected = PAYMENT_MODES.find(m => m.id === selectedMode);
  return (
    <div className="border border-amber-200 rounded-xl overflow-hidden mt-1">
      {/* Header frais */}
      <div className="bg-amber-50 px-4 py-2.5 flex items-center justify-between">
        <div>
          <p className="text-[9px] font-bold text-amber-600 uppercase tracking-wider">
            {isWolof ? "💰 Ñaata la jar" : "💰 Frais à régler"}
          </p>
          <p className="text-xl font-black text-amber-800">{montant}</p>
        </div>
        {selectedMode === "especes" && (
          <span className="text-[9px] bg-green-100 border border-green-200 text-green-700 px-2 py-1 rounded-full font-semibold">
            {isWolof ? "Fey ci jël bi" : "Payer au retrait"}
          </span>
        )}
      </div>

      {/* Choisir mode */}
      <div className="p-3 bg-white">
        <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-2">
          {isWolof ? "Tann naka ngay fey" : "Choisir le mode de paiement"}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PAYMENT_MODES.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => onModeChange(m.id)}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-all text-[11px] font-semibold ${
                selectedMode === m.id
                  ? m.color + " " + m.textColor + " ring-2 ring-offset-1 ring-current"
                  : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
              }`}
            >
              <span className="text-base shrink-0">{m.icon}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        {/* Instructions si mode sélectionné */}
        {selected && (
          <div className={`mt-2.5 p-2.5 rounded-xl ${selected.color} border ${selected.color.split(" ")[0]}`}>
            <p className={`text-[10px] font-semibold ${selected.textColor} mb-1`}>
              {selected.icon} {isWolof ? "Naka la def" : "Comment payer"}
            </p>
            <p className="text-[10px] text-gray-600">{selected.instruction}</p>

            {selectedMode !== "especes" && (
              <div className="mt-2">
                <p className="text-[9px] text-gray-500 mb-1">
                  {isWolof ? "Numéro référence bi (si am ko)" : "Référence de transaction (optionnel)"}
                </p>
                <input
                  type="text"
                  placeholder={isWolof ? "Ex: WV240001234" : "Ex: WV240001234 · OM2024001"}
                  onChange={e => onRefChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-[11px] border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-current font-mono"
                />
              </div>
            )}
          </div>
        )}

        {!selectedMode && (
          <p className="text-[9px] text-gray-400 italic mt-2 text-center">
            {isWolof ? "Tann mode bi ngir continuer" : "Sélectionnez un mode pour continuer"}
          </p>
        )}
      </div>
    </div>
  );
}

export default function ChatForm({
  titre,
  titre_wolof,
  fields,
  onSubmit,
  isSubmitting,
  frais,
  mode_paiement: _mode_paiement,
  langue,
  guide,
}: ChatFormProps) {
  const [formData, setFormData] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of fields) {
      initial[field.id] = field.value || "";
    }
    return initial;
  });
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string>>({});
  const [fileDataUrls, setFileDataUrls] = useState<Record<string, string>>({});
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    // On envoie le nom du fichier + le dataURL base64 pour stockage
    const filesData: Record<string, string> = {};
    Object.entries(uploadedFiles).forEach(([key, name]) => {
      filesData[key] = name;
      if (fileDataUrls[key]) filesData[`${key}_data`] = fileDataUrls[key];
    });
    onSubmit({ ...formData, ...filesData });
  };

  const handleFileChange = (fieldId: string, file: File | null) => {
    if (!file) return;
    setUploadedFiles((prev) => ({ ...prev, [fieldId]: file.name }));
    // Convertir en base64 pour stockage et affichage admin
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setFileDataUrls((prev) => ({ ...prev, [fieldId]: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const isWolof = langue === "wolof";
  const [guideOpen, setGuideOpen] = useState(false);

  // ── 14 régions + communes par région ──────────────────────────────────────
  const REGIONS_COMMUNES: Record<string, string[]> = {
    "Dakar":        ["Dakar", "Pikine", "Guédiawaye", "Rufisque", "Bargny", "Diamniadio"],
    "Thiès":        ["Thiès", "Mbour", "Tivaouane", "Saly", "Joal-Fadiouth", "Popenguine", "Khombole", "Pout"],
    "Saint-Louis":  ["Saint-Louis", "Podor", "Dagana", "Richard-Toll", "Ndioum"],
    "Diourbel":     ["Diourbel", "Touba", "Mbacké", "Bambey"],
    "Louga":        ["Louga", "Kébémer", "Linguère"],
    "Fatick":       ["Fatick", "Foundiougne", "Gossas", "Sokone", "Karang"],
    "Kaolack":      ["Kaolack", "Nioro du Rip"],
    "Kaffrine":     ["Kaffrine", "Koungheul", "Birkelane", "Malem-Hodar"],
    "Tambacounda":  ["Tambacounda", "Bakel", "Koumpentoum", "Goudiry"],
    "Kédougou":     ["Kédougou", "Salemata", "Saraya"],
    "Kolda":        ["Kolda", "Vélingara", "Médina Yoro Foulah"],
    "Sédhiou":      ["Sédhiou", "Goudomp", "Bounkiling"],
    "Ziguinchor":   ["Ziguinchor", "Bignona", "Oussouye", "Cap Skirring"],
    "Matam":        ["Matam", "Kanel", "Ranérou", "Ourossogui"],
  };

  // Région sélectionnée dans le formulaire
  const selectedRegion = formData.region_residence || formData.region_naissance || "";
  const communesDisponibles = selectedRegion ? (REGIONS_COMMUNES[selectedRegion] || []) : [];

  // Commune sélectionnée
  const communeField = formData.commune_residence || formData.commune_naissance || "";
  const mairieDetectee = (() => {
    const c = communeField.toLowerCase().trim();
    if (!c) return null;
    for (const [reg, communes] of Object.entries(REGIONS_COMMUNES)) {
      for (const commune of communes) {
        if (c === commune.toLowerCase()) return `Mairie de ${commune} — Région ${reg}`;
      }
    }
    return `Mairie de ${communeField.charAt(0).toUpperCase() + communeField.slice(1)}`;
  })();

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-md overflow-hidden max-w-md">
      {/* Guide repliable */}
      {guide && (
        <div className="border-b border-gray-100">
          <button
            type="button"
            onClick={() => setGuideOpen(!guideOpen)}
            className="w-full flex items-center justify-between px-5 py-3 bg-blue-50 hover:bg-blue-100 transition text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm">ℹ️</span>
              <div>
                <span className="text-[11px] font-bold text-blue-800">
                  {isWolof ? "Xibaar ci document bi" : "Informations sur ce document"}
                </span>
                <div className="flex gap-2 mt-0.5">
                  <span className="text-[9px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-200 font-semibold">
                    ⏱ {guide.delai}
                  </span>
                  <span className="text-[9px] text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full border border-green-200 font-semibold">
                    💰 {guide.cout}
                  </span>
                </div>
              </div>
            </div>
            <span className="text-blue-500 text-xs">{guideOpen ? "▲" : "▼"}</span>
          </button>

          {guideOpen && (
            <div className="bg-blue-50/50 px-5 py-4 space-y-4 border-t border-blue-100">
              {/* Utilité */}
              <div>
                <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-1.5">
                  {isWolof ? "Ngir lan la soxor?" : "Pourquoi ce document ?"}
                </p>
                <ul className="space-y-0.5">
                  {(isWolof && guide.utilite_wolof ? guide.utilite_wolof : guide.utilite).map((u, i) => (
                    <li key={i} className="text-[11px] text-gray-700 flex items-start gap-1.5">
                      <span className="text-blue-400 mt-0.5">•</span> {u}
                    </li>
                  ))}
                </ul>
              </div>
              {/* Étapes */}
              {guide.etapes.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    {isWolof ? "Étapes yi" : "Étapes à suivre"}
                  </p>
                  <div className="space-y-1.5">
                    {guide.etapes.map((e) => (
                      <div key={e.numero} className="flex items-start gap-2">
                        <span className="shrink-0 w-4 h-4 rounded-full bg-[#1F5C99] text-white text-[9px] flex items-center justify-center font-black">{e.numero}</span>
                        <p className="text-[11px] text-gray-700"><strong>{e.titre}</strong> — {e.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Pièces */}
              {guide.pieces_requises.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-1.5">
                    {isWolof ? "Papye yi" : "Pièces requises"}
                  </p>
                  <ul className="space-y-0.5">
                    {guide.pieces_requises.map((p, i) => (
                      <li key={i} className="text-[11px] text-gray-700 flex items-center gap-1.5">
                        <span className={p.obligatoire ? "text-green-600" : "text-gray-400"}>
                          {p.obligatoire ? "✓" : "○"}
                        </span>
                        {isWolof && p.nom_wolof ? p.nom_wolof : p.nom}
                        {!p.obligatoire && <span className="text-[9px] text-gray-400 italic ml-1">({isWolof ? "si am" : "facultatif"})</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Header officiel */}
      <div className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e] px-5 py-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundImage: "repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%)", backgroundSize: "8px 8px" }} />
        <div className="relative flex items-start gap-3">
          {/* Logo officiel République du Sénégal */}
          <div className="shrink-0">
            <LogoSenegal size="sm" variant="white" showMotto={true} />
          </div>
          <div className="flex-1 border-l border-white/20 pl-3">
            <h3 className="text-sm font-black text-white tracking-tight leading-tight">{titre}</h3>
            {titre_wolof && <p className="text-[10px] text-green-200 mt-0.5">{titre_wolof}</p>}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[8px] text-white/40 font-mono">SunuBot</p>
            <p className="text-[8px] text-white/30 font-mono">{new Date().getFullYear()}</p>
          </div>
        </div>
      </div>

      {/* Form body */}
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        {fields.map((field) => (
          <div key={field.id} className={`${field.id === "commune_residence" || field.id === "commune_naissance" ? "bg-blue-50/50 border border-blue-100 rounded-xl p-3 -mx-1" : ""}`}>
            <label className="flex items-center justify-between text-xs font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-1.5">
                {/* Icône selon le type de champ */}
                {field.id === "telephone" && <span className="text-sm">📱</span>}
                {(field.id === "commune_residence" || field.id === "commune_naissance") && <span className="text-sm">🏛️</span>}
                {field.id === "numero_registre" && <span className="text-sm">📋</span>}
                {field.id === "date_naissance" && <span className="text-sm">📅</span>}
                {isWolof && field.label_wolof ? field.label_wolof : field.label}
              </span>
              {field.required ? (
                <span className="text-[9px] font-bold text-red-500">*</span>
              ) : (
                <span className="text-[9px] text-gray-400 italic">{isWolof ? "si am" : "optionnel"}</span>
              )}
            </label>
            {/* Info routage pour commune */}
            {(field.id === "commune_residence" || field.id === "commune_naissance") && (
              <div className="mb-1.5">
                <p className="text-[9px] text-blue-600 font-medium">
                  {isWolof ? "⚠️ Dëkk bii dina diriiwi sa demande ci mairie bi bu mel ak" : "⚠️ Détermine automatiquement quelle mairie traitera votre dossier"}
                </p>
                {mairieDetectee && (
                  <div className="mt-1 flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-lg px-2.5 py-1.5">
                    <span className="text-sm">🏛️</span>
                    <div>
                      <p className="text-[9px] text-green-600 font-semibold uppercase tracking-wider">
                        {isWolof ? "Mairie bi dina def" : "Mairie compétente détectée"}
                      </p>
                      <p className="text-[11px] font-black text-green-800">{mairieDetectee}</p>
                    </div>
                    <CheckCircle className="w-3.5 h-3.5 text-green-500 ml-auto" />
                  </div>
                )}
              </div>
            )}
            {field.type === "select" ? (
              <>
                {/* Champ RÉGION → affiche les 14 régions */}
                {(field.id === "commune_residence" || field.id === "commune_naissance") ? (
                  <div className="space-y-2">
                    {/* Étape 1 : sélectionner la région */}
                    <div>
                      <p className="text-[9px] font-bold text-blue-600 uppercase tracking-wider mb-1">
                        {isWolof ? "Étape 1 : Tann sa région" : "Étape 1 : Sélectionnez votre région"}
                      </p>
                      <select
                        value={formData[field.id === "commune_residence" ? "region_residence" : "region_naissance"] || ""}
                        onChange={(e) => {
                          const newRegion = e.target.value;
                          const regionKey = field.id === "commune_residence" ? "region_residence" : "region_naissance";
                          setFormData({ ...formData, [regionKey]: newRegion, [field.id]: "" });
                        }}
                        className="w-full border border-blue-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#1F5C99] focus:ring-2 focus:ring-[#1F5C99]/20 bg-blue-50/30 transition-all"
                        required={field.required}
                      >
                        <option value="">-- {isWolof ? "Tann sa région" : "Choisir la région"} --</option>
                        {Object.keys(REGIONS_COMMUNES).map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </div>
                    {/* Étape 2 : sélectionner la commune */}
                    {communesDisponibles.length > 0 && (
                      <div>
                        <p className="text-[9px] font-bold text-green-600 uppercase tracking-wider mb-1">
                          {isWolof ? "Étape 2 : Tann sa commune" : "Étape 2 : Sélectionnez votre commune"}
                        </p>
                        <select
                          value={formData[field.id] || ""}
                          onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                          className="w-full border border-green-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 bg-green-50/30 transition-all"
                          required={field.required}
                        >
                          <option value="">-- {isWolof ? "Tann sa commune" : "Choisir la commune"} --</option>
                          {communesDisponibles.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ) : (
                  <select
                    value={formData[field.id]}
                    onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#1F5C99] focus:ring-2 focus:ring-[#1F5C99]/20 bg-gray-50 transition-all"
                    required={field.required}
                  >
                    <option value="">-- {isWolof ? "Tann" : "Choisir"} --</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}
              </>
            ) : field.type === "file" ? (
              <div>
                <input
                  ref={(el) => { fileRefs.current[field.id] = el; }}
                  type="file"
                  accept={field.accepte || ".pdf,.jpg,.jpeg,.png"}
                  onChange={(e) => handleFileChange(field.id, e.target.files?.[0] || null)}
                  className="hidden"
                  id={`file-${field.id}`}
                />
                <label
                  htmlFor={`file-${field.id}`}
                  className="flex items-center gap-2 cursor-pointer w-full border border-dashed border-gray-300 rounded-xl px-3 py-2.5 text-sm bg-gray-50 hover:bg-green-50 hover:border-[#1F5C99] transition-all duration-150"
                >
                  <Upload className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-500 text-xs flex-1">
                    {uploadedFiles[field.id]
                      ? <span className="text-[#1F5C99] font-medium">{uploadedFiles[field.id]}</span>
                      : (isWolof ? "Jogg fichier bi (PDF, image)" : "Cliquer pour uploader (PDF, image)")}
                  </span>
                  {uploadedFiles[field.id] && <CheckCircle className="w-4 h-4 text-[#1F5C99]" />}
                </label>
              </div>
            ) : (
              <input
                type={field.type}
                value={formData[field.id]}
                onChange={(e) =>
                  setFormData({ ...formData, [field.id]: e.target.value })
                }
                placeholder={field.placeholder}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#1F5C99] focus:ring-2 focus:ring-[#1F5C99]/20 bg-gray-50 transition-all duration-150"
                required={field.required}
              />
            )}
          </div>
        ))}

        {/* Paiement Mobile Money */}
        {(frais || guide?.cout) && frais !== "Gratuit" && frais !== "Dara" && guide?.cout !== "Gratuit" && (
          <PaymentStep
            montant={frais || guide?.cout || ""}
            isWolof={isWolof}
            onRefChange={(ref) => setFormData(prev => ({ ...prev, reference_paiement: ref }))}
            selectedMode={formData.mode_paiement || ""}
            onModeChange={(mode) => setFormData(prev => ({ ...prev, mode_paiement: mode }))}
          />
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] hover:from-[#174a7a] hover:to-[#0a2a4a] text-white py-3.5 px-4 rounded-2xl text-sm font-black disabled:opacity-50 transition-all duration-200 shadow-lg mt-1"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {isWolof ? "Yonnee ngi..." : "Envoi en cours..."}
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              {isWolof ? "Yonnee sa demande" : "Envoyer ma demande"}
            </>
          )}
        </button>
      </form>
    </div>
  );
}

// Composant pour afficher les infos d'un citoyen trouvé
interface CitoyenData {
  nom: string;
  prenom: string;
  date_naissance: string;
  lieu_naissance: string;
  nom_pere: string;
  nom_mere: string;
  numero_acte: string;
  commune: string;
  centre_etat_civil: string;
  [key: string]: string;
}

interface CitizenInfoProps {
  citoyen: CitoyenData;
  langue?: string;
  delai?: string;
  onConfirm?: () => void;
  onModifier?: () => void;
  isInscription?: boolean;
}

export function CitizenInfo({ citoyen, langue, delai, onConfirm, onModifier, isInscription }: CitizenInfoProps) {
  const isWolof = langue === "wolof";

  const rows = [
    { label: isWolof ? "Tur" : "Nom complet", value: `${citoyen.prenom} ${citoyen.nom}` },
    { label: isWolof ? "Bés bu juddu" : "Date de naissance", value: (() => { try { return new Date(citoyen.date_naissance).toLocaleDateString("fr-FR"); } catch { return citoyen.date_naissance; } })() },
    { label: isWolof ? "Fu juddu" : "Lieu de naissance", value: citoyen.lieu_naissance },
    { label: isWolof ? "Baay" : "Nom du père", value: citoyen.nom_pere },
    { label: isWolof ? "Yaay" : "Nom de la mère", value: citoyen.nom_mere },
    { label: isWolof ? "Telefon" : "Téléphone", value: citoyen.telephone || "—" },
  ];

  if (!isInscription) {
    rows.push(
      { label: isWolof ? "Numéro acte" : "N° acte", value: citoyen.numero_acte },
      { label: isWolof ? "Gox" : "Commune", value: citoyen.commune },
      { label: "Centre", value: citoyen.centre_etat_civil },
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-md overflow-hidden max-w-md">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/20 rounded-xl p-1.5">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              {isInscription
                ? (isWolof ? "Seetal sa informations yi" : "Vérification de vos informations")
                : (isWolof ? "Sa informations yi" : "Vos informations")}
            </h3>
            {isInscription && (
              <p className="text-white/70 text-[11px]">
                {isWolof ? "Xool ndax dafa jëm bu baax" : "Vérifiez avant de confirmer"}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Champs */}
      <div className="p-5 space-y-2">
        {rows.map((row, i) => (
          <InfoRow key={i} label={row.label} value={row.value} />
        ))}

        {/* Boutons confirmation */}
        {onConfirm && (
          <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
            {isInscription && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                <p className="text-[11px] text-blue-800 font-medium">
                  {isWolof
                    ? "ℹ️ Xool bu baax sa informations yi gannaaw bu ngay confirm. Su am njëkëtu, teral ci Modifier."
                    : "ℹ️ Vérifiez bien vos informations. Si une erreur est présente, cliquez sur Modifier."}
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={onConfirm}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] hover:opacity-90 text-white py-2.5 px-4 rounded-xl text-sm font-bold transition-all duration-200 shadow-md"
              >
                <CheckCircle className="w-4 h-4" />
                {isWolof ? "Waaw, confirm" : "Confirmer et soumettre"}
              </button>
              {onModifier && (
                <button
                  onClick={onModifier}
                  className="flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition-all duration-150"
                >
                  ✏️ {isWolof ? "Soppi" : "Modifier"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Délai info */}
        {!onConfirm && delai && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs font-medium text-blue-800">
                {isWolof
                  ? `📅 Sa kàrt bi dina am ci ${delai}. Kaay jël ko ci ${citoyen.centre_etat_civil}.`
                  : `📅 Votre document sera prêt dans ${delai}. Lieu de retrait : ${citoyen.centre_etat_civil}.`}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-gray-50">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-medium text-gray-800">{value}</span>
    </div>
  );
}

// Composant pour le résultat d'une soumission
interface SubmissionResultProps {
  numero_suivi: string;
  delai: string;
  lieu_retrait: string;
  langue?: string;
  telephone?: string;
  pdfData?: {
    type: string;
    service: string;
    nom: string;
    prenom: string;
    telephone?: string;
    details?: Record<string, string>;
  };
}

export function SubmissionResult({ numero_suivi, delai, lieu_retrait, langue, telephone, pdfData }: SubmissionResultProps) {
  const isWolof = langue === "wolof";
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const suivisUrl = `${window.location.origin}/suivi?ref=${numero_suivi}`;
    import("qrcode").then((QRCode) => {
      QRCode.toDataURL(suivisUrl, { width: 120, margin: 1, color: { dark: "#1F5C99", light: "#ffffff" } })
        .then(setQrDataUrl).catch(() => {});
    });
  }, [numero_suivi]);

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    try {
      const { genererRecepissePDF } = await import("@/lib/pdf-generator");
      await genererRecepissePDF({
        reference: numero_suivi,
        type: pdfData?.type || "Demande administrative",
        service: pdfData?.service || "ETAT_CIVIL",
        nom: pdfData?.nom || "",
        prenom: pdfData?.prenom || "",
        telephone: pdfData?.telephone,
        dateCreation: new Date().toLocaleDateString("fr-FR"),
        statut: "recu",
        details: pdfData?.details,
        langue,
      });
      setDownloaded(true);
    } finally {
      setIsDownloading(false);
    }
  };

  const FLUX_STEPS = [
    {
      num: 1,
      done: true,
      icon: "✅",
      labelFr: "Demande soumise",
      labelWo: "Demande yonnee na",
      descFr: "Votre dossier a été enregistré avec succès",
      descWo: "Sa dossier dafay bind ci systèm bi",
      color: "border-green-200 bg-green-50",
      numColor: "bg-green-600 text-white",
    },
    {
      num: 2,
      done: false,
      icon: "⏳",
      labelFr: "Vérification admin",
      labelWo: "Admin ngi xool",
      descFr: (() => {
        const commune = pdfData?.details?.commune_residence || pdfData?.details?.commune_naissance || "";
        const region = pdfData?.details?.region_residence || pdfData?.details?.region_naissance || "";
        if (commune && region) return `Admin ${region} vérifie votre dossier — Mairie de ${commune}`;
        if (region) return `Admin Région ${region} vérifie votre dossier`;
        return "Un agent administratif vérifie vos pièces et traite votre dossier";
      })(),
      descWo: (() => {
        const commune = pdfData?.details?.commune_residence || pdfData?.details?.commune_naissance || "";
        const region = pdfData?.details?.region_residence || pdfData?.details?.region_naissance || "";
        if (commune && region) return `Admin ${region} ngi xool sa dossier — Mairie ${commune}`;
        return "Agent bi ngi xoolëël sa papier yi ci biir";
      })(),
      color: "border-blue-100 bg-blue-50/50",
      numColor: "bg-blue-500 text-white",
    },
    {
      num: 3,
      done: false,
      icon: "📱",
      labelFr: "Notification WhatsApp/SMS",
      labelWo: "SMS/WhatsApp dinaa yëgle la",
      descFr: telephone
        ? `SMS/WhatsApp → 📱 ${telephone} : "Votre document est prêt. Présentez-vous avec ${numero_suivi}"`
        : `Vous recevrez un message : "Votre document est prêt. Présentez-vous avec ${numero_suivi}"`,
      descWo: telephone
        ? `SMS/WhatsApp → 📱 ${telephone} : "Sa document jëkkël na. Kaay ak ${numero_suivi}"`
        : `Dinaa la yonnee walaatu : "Sa document jëkkël na. Kaay ak ${numero_suivi}"`,
      color: "border-green-100 bg-green-50/50",
      numColor: "bg-emerald-500 text-white",
    },
    {
      num: 4,
      done: false,
      icon: "🏛️",
      labelFr: "Retrait physique",
      labelWo: "Jël sa document",
      descFr: `Présentez-vous à : ${lieu_retrait} avec votre numéro ${numero_suivi}`,
      descWo: `Kaay ci : ${lieu_retrait} ak ${numero_suivi}`,
      color: "border-amber-100 bg-amber-50/50",
      numColor: "bg-amber-500 text-white",
    },
  ];

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden max-w-md">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#2d7cc9] px-5 py-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-xl" />
        <div className="relative flex items-start gap-3">
          {/* Logo officiel compact */}
          <div className="bg-white/10 border border-white/20 rounded-lg px-2 py-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <svg width="22" height="15" viewBox="0 0 30 20" className="rounded-sm" xmlns="http://www.w3.org/2000/svg">
                <rect x="0" y="0" width="10" height="20" fill="#009A44" />
                <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
                <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
                <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
              </svg>
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-300" />
              <h3 className="text-sm font-black text-white">
                {isWolof ? "Sa demande yonnee na !" : "Demande soumise avec succès !"}
              </h3>
            </div>
            <p className="text-white/60 text-[10px] mt-0.5">
              {isWolof ? "Topp sa 4 étapes yi" : "Suivez vos 4 étapes ci-dessous"}
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Numéro de suivi + QR Code */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-4">
          <div className="flex items-center gap-4">
            {/* QR Code */}
            {qrDataUrl ? (
              <div className="shrink-0 bg-white rounded-xl p-2 border border-green-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="QR Code suivi" width={80} height={80} />
              </div>
            ) : (
              <div className="shrink-0 w-[88px] h-[88px] bg-green-100 rounded-xl animate-pulse" />
            )}
            {/* Numéro */}
            <div className="flex-1 text-center">
              <p className="text-[10px] text-green-600 uppercase tracking-widest font-bold mb-1">
                {isWolof ? "🔑 Numéro de suivi" : "🔑 Votre numéro de suivi"}
              </p>
              <p className="text-2xl font-black text-green-700 font-mono tracking-wider">{numero_suivi}</p>
              <p className="text-[9px] text-green-500 mt-1">
                {isWolof ? "Scan QR bi walla bind numéro bi" : "Scannez le QR ou notez le numéro"}
              </p>
              <p className="text-[9px] text-green-400 mt-0.5 italic">
                {isWolof ? "Jël ko ci guichet bi" : "À présenter au guichet"}
              </p>
            </div>
          </div>
        </div>

        {/* 4 étapes du flux */}
        <div className="space-y-2.5">
          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold">
            {isWolof ? "Flux sa demande" : "Flux de votre demande"}
          </p>
          {FLUX_STEPS.map((step) => (
            <div key={step.num} className={`flex items-start gap-3 p-3 rounded-xl border ${step.color} transition-all`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 mt-0.5 ${step.numColor}`}>
                {step.done ? <CheckCircle className="w-3.5 h-3.5" /> : step.num}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">{step.icon}</span>
                  <p className={`text-[11px] font-bold ${step.done ? "text-green-700" : "text-gray-700"}`}>
                    {isWolof ? step.labelWo : step.labelFr}
                  </p>
                  {step.done && (
                    <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-semibold ml-auto shrink-0">
                      {isWolof ? "Jot na" : "Fait"}
                    </span>
                  )}
                  {step.num === 2 && (
                    <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-semibold ml-auto shrink-0 animate-pulse">
                      {isWolof ? "Ci kanam" : "En cours"}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">
                  {isWolof ? step.descWo : step.descFr}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Info délai */}
        <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5">
          <Clock className="w-4 h-4 text-gray-400 shrink-0" />
          <div>
            <p className="text-[10px] text-gray-500">{isWolof ? "Ñaata bés" : "Délai estimé"}</p>
            <p className="text-xs font-bold text-gray-800">{delai}</p>
          </div>
        </div>

        {/* Lien suivi */}
        <Link href={`/suivi?ref=${numero_suivi}`}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-50 border border-blue-200 text-[#1F5C99] rounded-xl text-sm font-semibold hover:bg-blue-100 transition">
          <Search className="w-4 h-4" />
          {isWolof ? "Topp sa demande en ligne" : "Suivre ma demande en ligne"}
        </Link>

        {/* Bouton PDF */}
        <button
          onClick={handleDownloadPDF}
          disabled={isDownloading}
          className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200 shadow-md ${
            downloaded
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-[#1F5C99] text-white hover:bg-[#174a7a]"
          } disabled:opacity-50`}
        >
          {isDownloading ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : downloaded ? (
            <><CheckCircle className="w-4 h-4" /> {isWolof ? "PDF bi ngi dem !" : "Récépissé téléchargé !"}</>
          ) : (
            <><Download className="w-4 h-4" /> {isWolof ? "Télécharger récépissé PDF" : "Télécharger le récépissé PDF"}</>
          )}
        </button>
      </div>
    </div>
  );
}

// Composant recherche rapide
interface QuickSearchProps {
  onSearch: (query: string) => void;
  langue?: string;
  serviceAttendu?: "bourse" | "cnss" | "cmu" | "ninea" | null;
}

const SERVICE_PREFIXES: Record<string, string> = {
  bourse: "BRS-",
  cnss: "CSS-",
  cmu: "CMU-",
  ninea: "NIN-",
};

const SERVICE_LABELS: Record<string, { fr: string; wo: string }> = {
  bourse: { fr: "bourse (BRS-2024-001)", wo: "bourse (BRS-2024-001)" },
  cnss: { fr: "CNSS (CSS-2024-001)", wo: "CNSS (CSS-2024-001)" },
  cmu: { fr: "CMU (CMU-2024-001)", wo: "CMU (CMU-2024-001)" },
  ninea: { fr: "NINEA (NIN-2024-001)", wo: "NINEA (NIN-2024-001)" },
};

export function QuickSearch({ onSearch, langue, serviceAttendu }: QuickSearchProps) {
  const [query, setQuery] = useState("");
  const [erreur, setErreur] = useState("");
  const isWolof = langue === "wolof";

  const handleSearch = () => {
    const q = query.trim();
    if (!q) return;

    // Si un service est attendu, valider le préfixe
    if (serviceAttendu && SERVICE_PREFIXES[serviceAttendu]) {
      const prefixAttendu = SERVICE_PREFIXES[serviceAttendu];
      if (!q.toUpperCase().startsWith(prefixAttendu)) {
        const label = isWolof
          ? SERVICE_LABELS[serviceAttendu]?.wo
          : SERVICE_LABELS[serviceAttendu]?.fr;
        setErreur(
          isWolof
            ? `Sa numero bi warr tammbali ak ${prefixAttendu}. Exemple : ${label}`
            : `Ce numero doit commencer par ${prefixAttendu}. Exemple : ${label}`
        );
        return;
      }
    }
    setErreur("");
    onSearch(q);
  };

  const placeholder = serviceAttendu
    ? `Ex: ${SERVICE_PREFIXES[serviceAttendu] || ""}2024-001`
    : (isWolof ? "Sa tur walla numéro..." : "Nom ou numero...");

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-md overflow-hidden max-w-md">
      <div className="bg-gradient-to-r from-[#1F5C99] to-[#174a7a] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/20 rounded-xl p-1.5">
            <Search className="w-4 h-4 text-white" />
          </div>
          <h3 className="text-sm font-bold text-white tracking-wide">
            {isWolof ? "Seetal sa kàrt" : "Rechercher votre document"}
          </h3>
        </div>
      </div>

      <div className="p-5">
        <p className="text-xs text-gray-500 mb-3">
          {serviceAttendu
            ? (isWolof
                ? `Bind sa numéro ${SERVICE_LABELS[serviceAttendu]?.wo || ""}`
                : `Entrez votre numero de ${SERVICE_LABELS[serviceAttendu]?.fr || "service"}`)
            : (isWolof
                ? "Bind sa tur walla numéro acte bi (ex: N-2024-001-THI)"
                : "Entrez votre nom ou numero d'acte (ex: N-2024-001-THI)")}
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setErreur(""); }}
            placeholder={placeholder}
            className={`flex-1 border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 bg-gray-50 transition-all duration-150 ${erreur ? "border-red-400 focus:border-red-400 focus:ring-red-100" : "border-gray-200 focus:border-[#1F5C99] focus:ring-[#1F5C99]/20"}`}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
          />
          <button
            onClick={handleSearch}
            className="bg-[#1F5C99] hover:bg-[#174a7a] text-white px-4 py-2.5 rounded-xl text-sm transition-all duration-200 shadow-md"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
        {erreur && (
          <p className="mt-2 text-xs text-red-600 flex items-center gap-1">
            <span>⚠</span> {erreur}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Suivi de demande en temps réel ──────────────────────────────

interface SuiviDemandeProps {
  numeroDemande: string;
  langue?: string;
}

export function SuiviDemande({ numeroDemande, langue }: SuiviDemandeProps) {
  const isWolof = langue === "wolof";
  const [demande, setDemande] = useState<{
    numero_suivi: string; nom: string; prenom: string;
    type_document: string; statut: string; statut_label: string;
    date_soumission: string; date_prevue: string; lieu_retrait: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchSuivi = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/formulaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suivre", numero_suivi: numeroDemande }),
      });
      const data = await res.json();
      if (data.success) { setDemande(data.demande); setErreur(""); }
      else setErreur(isWolof ? "Demande bi gisuma." : "Demande introuvable.");
    } catch { setErreur("Erreur de connexion."); }
    finally { setLoading(false); setLastRefresh(new Date()); }
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchSuivi(), 0);
    const interval = setInterval(fetchSuivi, 30000);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, []); // eslint-disable-line

  const ETAPES = [
    { key: "soumise",       labelFr: "Recue",      labelWo: "Jot na",  icon: "1" },
    { key: "en_traitement", labelFr: "En cours",   labelWo: "Ci jef",  icon: "2" },
    { key: "prete",         labelFr: "Disponible", labelWo: "Am na",   icon: "3" },
    { key: "retiree",       labelFr: "Retiree",    labelWo: "Jel na",  icon: "4" },
  ];
  const etapeIndex = ETAPES.findIndex(e => e.key === demande?.statut);
  const statutColors: Record<string, string> = {
    soumise: "bg-blue-100 text-blue-700", en_traitement: "bg-yellow-100 text-yellow-700",
    prete: "bg-green-100 text-green-700", retiree: "bg-gray-100 text-gray-600",
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-md overflow-hidden max-w-md">
      <div className="bg-gradient-to-r from-[#1F5C99] to-[#0f3d6e] px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/20 rounded-xl p-1.5"><Clock className="w-4 h-4 text-white" /></div>
          <div>
            <h3 className="text-sm font-bold text-white">{isWolof ? "Topp sa demande" : "Suivi de votre demande"}</h3>
            <p className="text-white/60 text-[10px] font-mono">{numeroDemande}</p>
          </div>
        </div>
        <button onClick={fetchSuivi} disabled={loading} className="text-white/60 hover:text-white transition">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
      <div className="p-5">
        {loading && !demande ? (
          <div className="flex items-center justify-center py-6 gap-2 text-gray-400">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-sm">{isWolof ? "Yegel..." : "Chargement..."}</span>
          </div>
        ) : erreur ? (
          <p className="text-sm text-red-500 text-center py-4">{erreur}</p>
        ) : demande ? (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">{isWolof ? "Tur" : "Demandeur"}</p>
                <p className="text-sm font-bold text-gray-800">{demande.prenom} {demande.nom}</p>
                <p className="text-[11px] text-[#1F5C99]">{demande.type_document?.replace(/_/g, " ")}</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${statutColors[demande.statut] || "bg-gray-100 text-gray-600"}`}>
                {isWolof ? ETAPES.find(e => e.key === demande.statut)?.labelWo : demande.statut_label?.split(" - ")[0]}
              </span>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-3">
                {isWolof ? "Yoon bi" : "Progression"}
              </p>
              <div className="flex items-center">
                {ETAPES.map((etape, i) => {
                  const done = i <= etapeIndex;
                  const active = i === etapeIndex;
                  return (
                    <div key={etape.key} className="flex items-center flex-1">
                      <div className="flex flex-col items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${active ? "bg-[#1F5C99] text-white shadow-lg ring-4 ring-blue-100" : done ? "bg-green-500 text-white" : "bg-gray-100 text-gray-400"}`}>
                          {done && !active ? "OK" : etape.icon}
                        </div>
                        <span className={`text-[9px] mt-1.5 text-center leading-tight max-w-[50px] font-medium ${active ? "text-[#1F5C99]" : done ? "text-green-600" : "text-gray-400"}`}>
                          {isWolof ? etape.labelWo : etape.labelFr}
                        </span>
                      </div>
                      {i < ETAPES.length - 1 && (
                        <div className={`flex-1 h-1 mx-1 mb-5 rounded-full ${i < etapeIndex ? "bg-green-400" : "bg-gray-200"}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-gray-100">
              {[
                { label: isWolof ? "Bes bu yonnee" : "Soumis le", value: demande.date_soumission },
                { label: isWolof ? "Bes bu am" : "Date prevue", value: demande.date_prevue },
                { label: isWolof ? "Fu la jel ko" : "Lieu de retrait", value: demande.lieu_retrait },
              ].map((row, i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="text-[11px] text-gray-500">{row.label}</span>
                  <span className="text-[11px] font-semibold text-gray-800">{row.value}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-gray-300 text-right">
              {isWolof ? "Yeesal ci" : "Actualise a"} {lastRefresh.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
              {" · "}
              <button onClick={fetchSuivi} className="underline hover:text-gray-500 transition">
                {isWolof ? "Yeesal" : "Actualiser"}
              </button>
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
