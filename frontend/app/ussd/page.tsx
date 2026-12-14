"use client";

import { useState, useEffect, useRef } from "react";

// ── Menus USSD ──────────────────────────────────────────────────────────────
const MENUS: Record<string, {
  text: string;
  options?: { label: string; next: string }[];
  input?: { label: string; next: (val: string) => string };
  action?: string;
}> = {
  "0": {
    text: "CON Bienvenue sur SunuBot *123#\nAssistant Administratif Senegal\n\n1. Etat Civil\n2. DGID - Impots\n3. CNSS\n4. CMU - Sante\n5. Bourse etudes\n6. Suivi demande",
    options: [
      { label: "1", next: "1" },
      { label: "2", next: "2" },
      { label: "3", next: "3" },
      { label: "4", next: "4" },
      { label: "5", next: "5" },
      { label: "6", next: "6" },
    ],
  },

  // ── ÉTAT CIVIL ──
  "1": {
    text: "CON Etat Civil\n\n1. Acte de naissance\n2. Acte de mariage\n3. Acte de deces\n4. Inscription etat civil\n\n0. Retour",
    options: [
      { label: "1", next: "1_1" },
      { label: "2", next: "1_2" },
      { label: "3", next: "1_3" },
      { label: "4", next: "1_4" },
      { label: "0", next: "0" },
    ],
  },
  "1_1": {
    text: "CON Acte de naissance\n\nCout: 200 FCFA\nDelai: 3-5 jours\nLieu: Mairie de votre commune\n\nEntrez votre numero de telephone:",
    input: { label: "Telephone", next: (tel) => `1_1_tel_${tel}` },
  },
  "1_4": {
    text: "CON Inscription Etat Civil\n\nEntrez votre nom complet:",
    input: { label: "Nom complet", next: (nom) => `1_4_nom_${nom}` },
  },

  // ── DGID ──
  "2": {
    text: "CON DGID - Impots et Domaines\n\n1. Obtenir NINEA (gratuit)\n2. Verifier situation fiscale\n3. Trouver centre fiscal\n4. Payer impots (Wave/OM)\n\n0. Retour",
    options: [
      { label: "1", next: "2_1" },
      { label: "2", next: "2_2" },
      { label: "3", next: "2_3" },
      { label: "4", next: "2_4" },
      { label: "0", next: "0" },
    ],
  },
  "2_1": {
    text: "CON Demande NINEA\n\nService gratuit\nDelai: 1-3 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `2_1_tel_${tel}` },
  },
  "2_3": {
    text: "END Centre Fiscal Thies\nCarrefour Dial Diop\nTel: 33 951 XX XX\nLun-Ven 8h-17h\n\nSunuBot - sunubot.sn",
  },
  "2_4": {
    text: "END Paiement impots:\n\nWave: *144# > Paiement\nOrange Money: *144#\nGuichet: Centre fiscal\n\nSunuBot - sunubot.sn",
  },

  // ── CNSS ──
  "3": {
    text: "CON CNSS - Securite Sociale\n\n1. Inscription CNSS (gratuit)\n2. Verifier cotisations\n3. Allocations familiales\n4. Adresse agence\n\n0. Retour",
    options: [
      { label: "1", next: "3_1" },
      { label: "2", next: "3_2" },
      { label: "3", next: "3_3" },
      { label: "4", next: "3_4" },
      { label: "0", next: "0" },
    ],
  },
  "3_1": {
    text: "CON Inscription CNSS\n\nGratuit - 15 jours\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `3_1_tel_${tel}` },
  },
  "3_4": {
    text: "END Agence CNSS Thies\nRond-point Colobane\nTel: 33 889 82 00\nLun-Ven 8h-16h\n\nSunuBot - sunubot.sn",
  },

  // ── CMU ──
  "4": {
    text: "CON CMU - Couverture Maladie\n\n1. Inscription CMU individuel\n   7 000 FCFA/an\n2. CMU familial\n   14 000 FCFA/an\n3. Avantages CMU\n\n0. Retour",
    options: [
      { label: "1", next: "4_1" },
      { label: "2", next: "4_2" },
      { label: "3", next: "4_3" },
      { label: "0", next: "0" },
    ],
  },
  "4_1": {
    text: "CON CMU Individuel - 7 000 FCFA\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `4_1_tel_${tel}` },
  },
  "4_3": {
    text: "END Avantages CMU:\n- 80% frais medicaux\n- Hopitaux publics\n- Medicaments reduits\n\nInscription: 7000 FCFA/an\n\nSunuBot - sunubot.sn",
  },

  // ── BOURSE ──
  "5": {
    text: "CON Bourse d'etudes\n\nMontant: 50 000-70 000 FCFA/mois\nConditions:\n- Nationalite senegalaise\n- Inscription universite\n- Ressources limitees\n\n1. Faire une demande\n0. Retour",
    options: [
      { label: "1", next: "5_1" },
      { label: "0", next: "0" },
    ],
  },
  "5_1": {
    text: "CON Demande Bourse\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `5_1_tel_${tel}` },
  },

  // ── SUIVI ──
  "6": {
    text: "CON Suivi de demande\n\nEntrez votre numero de suivi\n(ex: DEM-2024-001)\nou votre telephone:",
    input: { label: "Numero ou telephone", next: (val) => `6_ref_${val}` },
  },
};

// Résolutions dynamiques
function resolveMenu(key: string): typeof MENUS[string] | null {
  if (MENUS[key]) return MENUS[key];

  // Téléphone saisi → confirmation
  if (key.match(/^[0-9]_[0-9]_tel_/)) {
    const tel = key.split("_tel_")[1];
    const ref = `DEM-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}`;
    return {
      text: `END Demande enregistree!\n\nReference: ${ref}\nTelephone: ${tel}\n\nSMS de confirmation\nenvoye au ${tel}\n\nRetrait au guichet\navec votre reference.\n\nSunuBot - sunubot.sn`,
      action: "submit",
    };
  }

  // Suivi
  if (key.startsWith("6_ref_")) {
    const ref = key.split("6_ref_")[1];
    return {
      text: `END Suivi: ${ref}\n\nStatut: En cours de\ntraitement\n\nDelai restant: 2-3 jours\n\nPresenter au guichet avec\nvotre CNI et ce numero.\n\nSunuBot - sunubot.sn`,
    };
  }

  return null;
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function USSDPage() {
  const [phone] = useState("769315519");
  const [dialCode, setDialCode] = useState("");
  const [session, setSession] = useState<string[]>(["0"]);
  const [currentInput, setCurrentInput] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [started, setStarted] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);

  const currentKey = session[session.length - 1];
  const currentMenu = resolveMenu(currentKey);
  const isEnd = currentMenu?.text.startsWith("END");
  const _isCon = currentMenu?.text.startsWith("CON");

  const displayText = currentMenu?.text.replace(/^(END|CON)\s/, "") || "";

  const handleDial = () => {
    if (dialCode !== "*123#") return;
    setSimulating(true);
    setTimeout(() => {
      setStarted(true);
      setSimulating(false);
      setSession(["0"]);
    }, 800);
  };

  const handleOption = (next: string) => {
    setSession(prev => [...prev, next]);
    setCurrentInput("");
  };

  const handleInputSubmit = () => {
    if (!currentInput.trim() || !currentMenu?.input) return;
    const nextKey = currentMenu.input.next(currentInput.trim());
    setSession(prev => [...prev, nextKey]);
    setCurrentInput("");
  };

  const handleBack = () => {
    if (session.length > 1) setSession(prev => prev.slice(0, -1));
    else { setStarted(false); setSession(["0"]); }
  };

  const handleEnd = () => {
    setStarted(false);
    setSession(["0"]);
    setDialCode("");
  };

  useEffect(() => {
    if (screenRef.current) screenRef.current.scrollTop = screenRef.current.scrollHeight;
  }, [session]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Titre */}
        <div className="text-center mb-4">
          <p className="text-gray-400 text-xs uppercase tracking-widest">Simulation USSD</p>
          <h1 className="text-white font-black text-xl">SunuBot *123#</h1>
          <p className="text-gray-500 text-[10px] mt-1">Service administratif sans internet · Tous téléphones</p>
        </div>

        {/* Téléphone stylisé */}
        <div className="bg-gray-800 rounded-[2.5rem] p-4 shadow-2xl border border-gray-700">

          {/* Haut du téléphone */}
          <div className="flex items-center justify-between mb-3 px-2">
            <span className="text-gray-500 text-[10px]">+221 {phone}</span>
            <div className="flex gap-1">
              <div className="w-4 h-1.5 bg-green-500 rounded-full" />
              <div className="w-3 h-1.5 bg-gray-600 rounded-full" />
              <div className="w-2 h-1.5 bg-gray-600 rounded-full" />
            </div>
            <span className="text-gray-500 text-[10px]">{new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
          </div>

          {/* Écran */}
          <div ref={screenRef} className="bg-black rounded-2xl h-64 p-4 overflow-y-auto font-mono text-sm mb-3">
            {!started ? (
              <div className="h-full flex flex-col items-center justify-center gap-4">
                <div className="text-center">
                  <p className="text-green-400 text-xs mb-1">Composez le code USSD</p>
                  <p className="text-white font-black text-2xl">*123#</p>
                </div>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={dialCode}
                    onChange={e => setDialCode(e.target.value)}
                    placeholder="*123#"
                    className="bg-gray-900 text-green-400 text-sm px-3 py-2 rounded-lg border border-gray-700 w-24 text-center font-mono focus:outline-none focus:border-green-500"
                  />
                  <button onClick={handleDial}
                    className="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-3 py-2 rounded-lg transition">
                    {simulating ? "..." : "Envoyer"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-green-400 whitespace-pre-wrap leading-relaxed text-[11px]">
                {displayText}
              </div>
            )}
          </div>

          {/* Zone de saisie si input */}
          {started && !isEnd && currentMenu?.input && (
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={currentInput}
                onChange={e => setCurrentInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleInputSubmit(); }}
                placeholder={currentMenu.input.label + "..."}
                className="flex-1 bg-gray-900 text-white text-xs px-3 py-2 rounded-lg border border-gray-700 focus:outline-none focus:border-green-500 font-mono"
              />
              <button onClick={handleInputSubmit}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 rounded-lg transition">
                OK
              </button>
            </div>
          )}

          {/* Boutons option rapides */}
          {started && !isEnd && currentMenu?.options && (
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              {currentMenu.options.filter(o => o.label !== "0").map(opt => (
                <button key={opt.label} onClick={() => handleOption(opt.next)}
                  className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold py-2 rounded-xl transition">
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Clavier numérique stylisé */}
          <div className="grid grid-cols-3 gap-1.5">
            {["1","2","3","4","5","6","7","8","9","*","0","#"].map(k => (
              <button key={k}
                onClick={() => {
                  if (!started) {
                    setDialCode(prev => prev + k);
                  } else if (!isEnd && currentMenu?.input) {
                    setCurrentInput(prev => prev + k);
                  } else if (!isEnd && currentMenu?.options) {
                    const opt = currentMenu.options.find(o => o.label === k);
                    if (opt) handleOption(opt.next);
                  }
                }}
                className={`py-3 rounded-xl text-sm font-bold transition ${
                  k === "#" || k === "*"
                    ? "bg-gray-700 text-gray-400 hover:bg-gray-600"
                    : "bg-gray-700 text-white hover:bg-gray-600 active:bg-gray-500"
                }`}>
                {k}
              </button>
            ))}
          </div>

          {/* Boutons du bas */}
          <div className="grid grid-cols-3 gap-2 mt-2">
            <button onClick={handleBack}
              className="col-span-1 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition">
              ← Retour
            </button>
            <button
              className="col-span-1 py-2.5 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded-xl transition">
              📞
            </button>
            <button onClick={handleEnd}
              className="col-span-1 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition">
              Fin ✕
            </button>
          </div>
        </div>

        {/* Info */}
        <div className="mt-4 text-center space-y-1">
          <p className="text-gray-500 text-[10px]">
            🇸🇳 Fonctionne sur tous les téléphones · Même sans internet
          </p>
          <p className="text-gray-600 text-[9px]">
            SunuBot v2.0 · Mémoire M2 IA · Université de Thiès
          </p>
        </div>

      </div>
    </div>
  );
}
