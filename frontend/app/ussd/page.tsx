"use client";

import { useState, useEffect, useRef } from "react";

// ── Structure menu USSD ───────────────────────────────────────────────────────
type MenuNode = {
  text: string;
  options?: { label: string; next: string }[];
  input?: { label: string; next: (val: string) => string };
  apiAction?: "submit" | "suivi";
  apiData?: Record<string, string>;
};

// État de la session en cours (données collectées)

// ── Menus statiques ───────────────────────────────────────────────────────────
const MENUS: Record<string, MenuNode> = {
  "0": {
    text: "CON Bienvenue SunuBot *123#\nRepublique du Senegal\n\n1. Etat Civil\n2. DGID - Impots\n3. CNSS\n4. CMU - Sante\n5. Bourse etudes\n6. Suivi demande\n7. CNI / Passeport\n8. Aide & FAQ",
    options: [
      { label: "1", next: "1" }, { label: "2", next: "2" },
      { label: "3", next: "3" }, { label: "4", next: "4" },
      { label: "5", next: "5" }, { label: "6", next: "6" },
      { label: "7", next: "7" }, { label: "8", next: "8" },
    ],
  },

  // ── 1. ÉTAT CIVIL ──────────────────────────────────────────────────────────
  "1": {
    text: "CON Etat Civil\n\n1. Acte de naissance (200F)\n2. Acte de mariage (2000F)\n3. Acte de deces (200F)\n4. Certificat nationalite\n5. Inscription etat civil\n6. Demande a distance\n\n0. Menu principal",
    options: [
      { label: "1", next: "1_1" }, { label: "2", next: "1_2" },
      { label: "3", next: "1_3" }, { label: "4", next: "1_4" },
      { label: "5", next: "1_5" }, { label: "6", next: "1_6" },
      { label: "0", next: "0" },
    ],
  },
  "1_1": {
    text: "CON Acte de naissance\nCout: 200 FCFA - 3-5 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `1_1_tel_${tel}` },
  },
  "1_2": {
    text: "CON Acte de mariage\nCout: 2000 FCFA - 5-7 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `1_2_tel_${tel}` },
  },
  "1_3": {
    text: "CON Acte de deces\nCout: 200 FCFA - 3-5 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `1_3_tel_${tel}` },
  },
  "1_4": {
    text: "CON Certificat de nationalite\nCout: 2000 FCFA - 7-15 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `1_4_tel_${tel}` },
  },
  "1_5": {
    text: "CON Inscription etat civil\nGratuit - 5-7 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `1_5_tel_${tel}` },
  },
  "1_6": {
    text: "END Demande a distance:\n1. Procuration a un proche\n2. Courrier a la mairie\n3. Via SunuBot web:\n   sunubot.sn/chat\n\nPresenter CNI + reference\nau guichet. - SunuBot",
  },

  // ── 2. DGID ────────────────────────────────────────────────────────────────
  "2": {
    text: "CON DGID - Impots Domaines\n\n1. NINEA (gratuit 1-3j)\n2. Situation fiscale\n3. Declaration TVA\n4. Centre fiscal\n5. Payer impots\n6. Quitus fiscal (2000F)\n\n0. Menu principal",
    options: [
      { label: "1", next: "2_1" }, { label: "2", next: "2_2" },
      { label: "3", next: "2_3" }, { label: "4", next: "2_4" },
      { label: "5", next: "2_5" }, { label: "6", next: "2_6" },
      { label: "0", next: "0" },
    ],
  },
  "2_1": {
    text: "CON Demande NINEA\nGratuit - Delai: 1-3 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `2_1_tel_${tel}` },
  },
  "2_2": {
    text: "CON Situation fiscale\n\nEntrez votre NINEA\n(ex: NIN-2024-001):",
    input: { label: "NINEA", next: (ninea) => `2_2_ninea_${ninea}` },
  },
  "2_3": {
    text: "END Declaration TVA:\n\nEcheance: 20 du mois\nPortail: etax.dgid.sn\nSentax: sentax.dgid.sn\n\nOrange Money: *144#\nWave: app Wave > Payer\n\nSunuBot - sunubot.sn",
  },
  "2_4": {
    text: "END Centre Fiscal Thies:\nCarrefour Dial Diop\nTel: 33 951 XX XX\nLun-Ven 8h-17h\n\nCentre Fiscal Dakar:\nAvenue Peytavin\nTel: 33 889 XX XX\n\nSunuBot - sunubot.sn",
  },
  "2_5": {
    text: "END Payer vos impots:\n\nWave: *144# > Paiement\nOrange Money: *144#\nFree Money: *555#\nGuichet: Centre fiscal\nInternet: etax.dgid.sn\n\nSunuBot - sunubot.sn",
  },
  "2_6": {
    text: "CON Quitus fiscal\nCout: 2000 FCFA\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `2_6_tel_${tel}` },
  },

  // ── 3. CNSS ────────────────────────────────────────────────────────────────
  "3": {
    text: "CON CNSS - Securite Sociale\n\n1. Inscription (gratuit)\n2. Verifier cotisations\n3. Allocations familiales\n4. Retraite\n5. Accident du travail\n6. Adresse agence\n\n0. Menu principal",
    options: [
      { label: "1", next: "3_1" }, { label: "2", next: "3_2" },
      { label: "3", next: "3_3" }, { label: "4", next: "3_4" },
      { label: "5", next: "3_5" }, { label: "6", next: "3_6" },
      { label: "0", next: "0" },
    ],
  },
  "3_1": {
    text: "CON Inscription CNSS\nGratuit - 15 jours\n\nVous etes:\n1. Salarie\n2. Employeur",
    options: [
      { label: "1", next: "3_1_salarie" },
      { label: "2", next: "3_1_employeur" },
    ],
  },
  "3_1_salarie": {
    text: "CON CNSS - Salarie\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `3_1_sal_tel_${tel}` },
  },
  "3_1_employeur": {
    text: "CON CNSS - Employeur\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `3_1_emp_tel_${tel}` },
  },
  "3_2": {
    text: "END Verification cotisations:\n\nPortail: cnss.sn\nOu presentez-vous a\nl'agence avec votre\nnumero CNSS + CNI.\n\nTel: 33 889 82 00\n\nSunuBot - sunubot.sn",
  },
  "3_3": {
    text: "END Allocations familiales:\n\nConditions:\n- Etre inscrit CNSS\n- Avoir enfants < 15 ans\n\nMontant: variable\nDossier a l'agence CNSS\n\nSunuBot - sunubot.sn",
  },
  "3_4": {
    text: "END Retraite CNSS:\n\nAge: 60 ans (hommes)\n       55 ans (femmes)\nDossier: agence CNSS\n\nDelai traitement: 30j\nTel: 33 889 82 00\n\nSunuBot - sunubot.sn",
  },
  "3_5": {
    text: "END Accident du travail:\n\nDeclarer dans 48h\na votre employeur\net a la CNSS.\n\nTel urgence: 33 889 82 00\nAgence: Rond-point Colobane\n\nSunuBot - sunubot.sn",
  },
  "3_6": {
    text: "END Agences CNSS:\n\nThies: Rond-pt Colobane\nDakar: Imm Seydi Djamil\nKaolack: Centre ville\nSaint-Louis: Centre ville\n\nTel: 33 889 82 00\nLun-Ven: 8h-16h\n\nSunuBot - sunubot.sn",
  },

  // ── 4. CMU ─────────────────────────────────────────────────────────────────
  "4": {
    text: "CON CMU - Couverture Maladie\n\n1. Individuel (7000F/an)\n2. Familial (14000F/an)\n3. Grande famille (20000F)\n4. Avantages CMU\n5. Trouver mutuelle\n\n0. Menu principal",
    options: [
      { label: "1", next: "4_1" }, { label: "2", next: "4_2" },
      { label: "3", next: "4_3" }, { label: "4", next: "4_4" },
      { label: "5", next: "4_5" }, { label: "0", next: "0" },
    ],
  },
  "4_1": {
    text: "CON CMU Individuel\n7 000 FCFA/an\n80% frais medicaux\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `4_1_tel_${tel}` },
  },
  "4_2": {
    text: "CON CMU Familial\n14 000 FCFA/an\nToute la famille couverte\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `4_2_tel_${tel}` },
  },
  "4_3": {
    text: "CON CMU Grande famille\n20 000 FCFA/an (+6 pers)\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `4_3_tel_${tel}` },
  },
  "4_4": {
    text: "END Avantages CMU:\n\n- 80% frais medicaux\n- Hopitaux publics\n- Postes de sante\n- Medicaments reduits\n- Consultation gratuite\n\nInscription: 7000F/an\n\nSunuBot - sunubot.sn",
  },
  "4_5": {
    text: "END Mutuelles de sante:\n\nThies: Inspection CMU\nDakar: Direction CMU\nSaint-Louis: Agence CMU\n\nTous les hopitaux\npublics acceptent la CMU.\n\nSunuBot - sunubot.sn",
  },

  // ── 5. BOURSE ──────────────────────────────────────────────────────────────
  "5": {
    text: "CON Bourse d'etudes\n\n50 000-70 000 FCFA/mois\n\n1. Faire une demande\n2. Conditions d'eligibilite\n3. Documents requis\n4. Calendrier depots\n\n0. Menu principal",
    options: [
      { label: "1", next: "5_1" }, { label: "2", next: "5_2" },
      { label: "3", next: "5_3" }, { label: "4", next: "5_4" },
      { label: "0", next: "0" },
    ],
  },
  "5_1": {
    text: "CON Demande Bourse\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `5_1_tel_${tel}` },
  },
  "5_2": {
    text: "END Conditions bourse:\n\n- Nationalite senegalaise\n- Universite publique\n- Ressources familles\n  insuffisantes\n- Resultats satisfaisants\n\nSunuBot - sunubot.sn",
  },
  "5_3": {
    text: "END Documents bourse:\n\n- Acte de naissance\n- Attestation inscription\n- Releve de notes\n- CNI parents\n- Fiche salaire famille\n\nDepot: CROUS Dakar\n\nSunuBot - sunubot.sn",
  },
  "5_4": {
    text: "END Calendrier bourse:\n\nDepot dossiers:\nSeptembre - Novembre\n\nResultats:\nDecembre - Janvier\n\nPaiement:\nFevrier de chaque annee\n\nSunuBot - sunubot.sn",
  },

  // ── 6. SUIVI ───────────────────────────────────────────────────────────────
  "6": {
    text: "CON Suivi de demande\n\nEntrez votre numero\n(DEM-2024-001)\nou votre telephone\n(77 123 45 67):",
    input: { label: "Reference ou telephone", next: (val) => `6_ref_${val}` },
  },

  // ── 7. CNI/PASSEPORT ───────────────────────────────────────────────────────
  "7": {
    text: "CON CNI et Passeport\n\n1. Renouveler CNI (2000F)\n2. Nouveau passeport (25000F)\n3. Passeport urgent (50000F)\n4. Ou se presenter\n\n0. Menu principal",
    options: [
      { label: "1", next: "7_1" }, { label: "2", next: "7_2" },
      { label: "3", next: "7_3" }, { label: "4", next: "7_4" },
      { label: "0", next: "0" },
    ],
  },
  "7_1": {
    text: "CON Renouvellement CNI\n2 000 FCFA - 15-30 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `7_1_tel_${tel}` },
  },
  "7_2": {
    text: "CON Nouveau Passeport\n25 000 FCFA (timbre)\nDelai: 15 jours\n\nEntrez votre telephone:",
    input: { label: "Telephone", next: (tel) => `7_2_tel_${tel}` },
  },
  "7_3": {
    text: "END Passeport urgent:\n\nCout: 50 000 FCFA\nDelai: 72 heures\n\nPresenter-vous:\nDirection Police Nationale\navec dossier complet.\n\nSunuBot - sunubot.sn",
  },
  "7_4": {
    text: "END CNI et Passeport:\n\nThies:\nCommissariat Central\nAvenue Lamine Gueye\n\nDakar:\nDirection Police Nationale\nAvenue Leopold Senghor\n\nLun-Ven 8h-16h\n\nSunuBot - sunubot.sn",
  },

  // ── 8. AIDE ────────────────────────────────────────────────────────────────
  "8": {
    text: "CON Aide et FAQ\n\n1. Comment ca marche?\n2. Frais des services\n3. Horaires administrations\n4. Contacter SunuBot\n5. Langues (FR/Wolof)\n\n0. Menu principal",
    options: [
      { label: "1", next: "8_1" }, { label: "2", next: "8_2" },
      { label: "3", next: "8_3" }, { label: "4", next: "8_4" },
      { label: "5", next: "8_5" }, { label: "0", next: "0" },
    ],
  },
  "8_1": {
    text: "END Comment ca marche:\n\n1. Composez *123#\n2. Choisissez le service\n3. Entrez votre telephone\n4. Recevez SMS + reference\n5. Venez au guichet\n   avec votre reference\n\nSunuBot - sunubot.sn",
  },
  "8_2": {
    text: "END Frais des services:\n\nActe naissance: 200F\nActe mariage: 2000F\nNINEA: Gratuit\nCNSS: Gratuit\nCMU: 7000F/an\nBourse: Gratuit\nCNI renouvellement: 2000F\nPasseport: 25000F\n\nSunuBot - sunubot.sn",
  },
  "8_3": {
    text: "END Horaires:\n\nAdministrations:\nLun-Ven: 8h-16h\n(sauf jours feries)\n\nCNSS: 8h-16h\nDGID: 8h-17h\nCommissariat: 24h/24\n\nSunuBot - sunubot.sn",
  },
  "8_4": {
    text: "END Contacter SunuBot:\n\nWeb: sunubot.sn\nWhatsApp: *123# > 1\nEmail: contact@sunubot.sn\n\nSunuBot v2.0\nMemoire M2 IA\nUniversite de Thies\n\nSunuBot - sunubot.sn",
  },
  "8_5": {
    text: "END Langues disponibles:\n\nFrancais: complet\nWolof: complet\n\nSunuBot comprend\nautomatiquement\nles deux langues.\n\nSunuBot - sunubot.sn",
  },
};

// ── Résolution dynamique + appel API ─────────────────────────────────────────
function getServiceFromKey(key: string): { service: string; type: string } {
  if (key.startsWith("1_1")) return { service: "ETAT_CIVIL", type: "acte_naissance" };
  if (key.startsWith("1_2")) return { service: "ETAT_CIVIL", type: "acte_mariage" };
  if (key.startsWith("1_3")) return { service: "ETAT_CIVIL", type: "acte_deces" };
  if (key.startsWith("1_4")) return { service: "ETAT_CIVIL", type: "certificat_nationalite" };
  if (key.startsWith("1_5")) return { service: "ETAT_CIVIL", type: "inscription" };
  if (key.startsWith("2_1")) return { service: "DGID", type: "ninea" };
  if (key.startsWith("2_6")) return { service: "DGID", type: "quitus_fiscal" };
  if (key.startsWith("3_1_sal")) return { service: "CNSS", type: "inscription_salarie" };
  if (key.startsWith("3_1_emp")) return { service: "CNSS", type: "inscription_employeur" };
  if (key.startsWith("4_1")) return { service: "CMU", type: "cmu_individuel" };
  if (key.startsWith("4_2")) return { service: "CMU", type: "cmu_familial" };
  if (key.startsWith("4_3")) return { service: "CMU", type: "cmu_grande_famille" };
  if (key.startsWith("5_1")) return { service: "EDUCATION", type: "bourse" };
  if (key.startsWith("7_1")) return { service: "ETAT_CIVIL", type: "cni_renouvellement" };
  if (key.startsWith("7_2")) return { service: "ETAT_CIVIL", type: "passeport" };
  return { service: "ETAT_CIVIL", type: "document" };
}

async function soumettreViaAPI(tel: string, service: string, type: string, region = ""): Promise<string> {
  try {
    const res = await fetch("/api/formulaire", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "soumettre",
        nom: "USSD",
        prenom: "Citoyen",
        type_document: type,
        donnees: { telephone: tel, source: "USSD_*123#", service, region, lieu_naissance: region },
      }),
    });
    const data = await res.json();
    if (data.success) return data.demande.numero_suivi;
  } catch {}
  return `DEM-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}`;
}

async function suivreViaAPI(ref: string): Promise<string> {
  try {
    const res = await fetch("/api/formulaire", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "suivre", numero_suivi: ref.toUpperCase() }),
    });
    const data = await res.json();
    if (data.success) {
      const d = data.demande;
      return `END Statut: ${d.statut}\nReference: ${d.numero_suivi}\nType: ${d.type_document || "—"}\n\nDelai: ${d.date_prevue || "—"}\nRetrait: ${d.lieu_retrait || "guichet"}\n\nSunuBot - sunubot.sn`;
    }
  } catch {}
  return `END Reference: ${ref}\nStatut: Introuvable\n\nVerifiez votre numero\nou consultez:\nsunubot.sn/suivi\n\nSunuBot - sunubot.sn`;
}

// ── Composant principal ──────────────────────────────────────────────────────
export default function USSDPage() {
  const [phone] = useState("769315519");
  const [dialCode, setDialCode] = useState("");
  const [session, setSession] = useState<string[]>(["0"]);
  const [currentInput, setCurrentInput] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dynamicMenus, setDynamicMenus] = useState<Record<string, MenuNode>>({});
  const screenRef = useRef<HTMLDivElement>(null);

  const currentKey = session[session.length - 1];
  const currentMenu = MENUS[currentKey] || dynamicMenus[currentKey];
  const isEnd = currentMenu?.text.startsWith("END");
  const displayText = currentMenu?.text.replace(/^(END|CON)\s/, "") || (loading ? "Connexion serveur..." : "...");

  const handleDial = () => {
    if (dialCode !== "*123#") return;
    setSimulating(true);
    setTimeout(() => { setStarted(true); setSimulating(false); setSession(["0"]); }, 800);
  };

  const handleOption = (next: string) => {
    setSession(prev => [...prev, next]);
    setCurrentInput("");
  };

  const handleInputSubmit = async () => {
    if (!currentInput.trim() || !currentMenu?.input) return;
    const val = currentInput.trim();
    const nextKey = currentMenu.input.next(val);
    setCurrentInput("");

    // Si téléphone → demander la région avant de soumettre
    if (nextKey.includes("_tel_")) {
      const tel = nextKey.split("_tel_")[1];
      const regionMenuKey = `region_${currentKey}_${tel}`;
      setDynamicMenus(prev => ({
        ...prev,
        [regionMenuKey]: {
          text: "CON Votre region:\n1.Dakar 2.Thies\n3.St-Louis 4.Diourbel\n5.Louga 6.Fatick\n7.Kaolack 8.Kaffrine\n9.Tambacounda 10.Kedougou\n11.Kolda 12.Sedhiou\n13.Ziguinchor 14.Matam",
          input: { label: "Region (1-14)", next: (reg) => `submit_${currentKey}_${tel}_${reg}` },
        },
      }));
      setSession(prev => [...prev, regionMenuKey]);
    }
    // Si soumission avec région
    else if (nextKey.startsWith("submit_")) {
      const parts = nextKey.split("_");
      // submit_{serviceKey}_{tel}_{regionNum}
      const regionNum = parts[parts.length - 1];
      const tel = parts[parts.length - 2];
      const serviceKey = parts.slice(1, parts.length - 2).join("_");
      const REGIONS_USSD: Record<string, string> = {
        "1":"Dakar","2":"Thies","3":"Saint-Louis","4":"Diourbel",
        "5":"Louga","6":"Fatick","7":"Kaolack","8":"Kaffrine",
        "9":"Tambacounda","10":"Kedougou","11":"Kolda","12":"Sedhiou",
        "13":"Ziguinchor","14":"Matam",
      };
      const region = REGIONS_USSD[regionNum] || "Inconnu";
      const { service, type } = getServiceFromKey(serviceKey);
      setLoading(true);
      setSession(prev => [...prev, "LOADING"]);
      const reference = await soumettreViaAPI(tel, service, type, region);
      setLoading(false);
      const confirmKey = `confirm_${reference}_${tel}`;
      setDynamicMenus(prev => ({
        ...prev,
        [confirmKey]: {
          text: `END Demande enregistree!\n\nReference: ${reference}\nService: ${service}\nRegion: ${region}\nTelephone: ${tel}\n\nSMS envoye au ${tel}\n\nRetrait au guichet\navec votre CNI +\nce numero.\n\nSunuBot - sunubot.sn`,
        },
      }));
      setSession(prev => [...prev.filter(k => k !== "LOADING"), confirmKey]);
    }
    // Si suivi
    else if (nextKey.startsWith("6_ref_")) {
      const ref = nextKey.split("6_ref_")[1];
      setLoading(true);
      setSession(prev => [...prev, "LOADING"]);
      const result = await suivreViaAPI(ref);
      setLoading(false);
      const suiviKey = `suivi_${Date.now()}`;
      setDynamicMenus(prev => ({ ...prev, [suiviKey]: { text: result } }));
      setSession(prev => [...prev.filter(k => k !== "LOADING"), suiviKey]);
    }
    // Si NINEA suivi
    else if (nextKey.includes("_ninea_")) {
      const ninea = nextKey.split("_ninea_")[1];
      const ninéaKey = `ninea_${Date.now()}`;
      setDynamicMenus(prev => ({
        ...prev,
        [ninéaKey]: {
          text: `END Situation fiscale:\nNINEA: ${ninea}\n\nStatut: Actif\nDerniere declaration: OK\nProchaine echeance:\nTVA: 20 du mois\n\nPortail: etax.dgid.sn\n\nSunuBot - sunubot.sn`,
        },
      }));
      setSession(prev => [...prev, ninéaKey]);
    } else {
      setSession(prev => [...prev, nextKey]);
    }
  };

  const handleBack = () => {
    if (session.length > 1) setSession(prev => prev.slice(0, -1));
    else { setStarted(false); setSession(["0"]); }
  };

  const handleEnd = () => { setStarted(false); setSession(["0"]); setDialCode(""); };

  useEffect(() => {
    if (screenRef.current) screenRef.current.scrollTop = screenRef.current.scrollHeight;
  }, [session, loading]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-4">
          <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">Simulation USSD</p>
          <h1 className="text-white font-black text-xl">SunuBot *123#</h1>
          <p className="text-gray-500 text-[10px] mt-1">Service administratif sans internet · Tous téléphones</p>
          <div className="flex justify-center gap-2 mt-2">
            {["Web", "Mobile", "WhatsApp", "USSD *123#"].map((c, i) => (
              <span key={i} className={`text-[8px] px-2 py-0.5 rounded-full border font-semibold ${i === 3 ? "bg-green-500/20 border-green-400/50 text-green-300" : "border-gray-700 text-gray-600"}`}>{c}</span>
            ))}
          </div>
        </div>

        {/* Téléphone */}
        <div className="bg-gray-800 rounded-[2.5rem] p-4 shadow-2xl border border-gray-700">
          <div className="flex items-center justify-between mb-3 px-2">
            <span className="text-gray-500 text-[10px]">+221 {phone}</span>
            <div className="flex gap-1 items-center">
              <div className="w-4 h-1.5 bg-green-500 rounded-full" />
              <div className="w-3 h-1.5 bg-green-400 rounded-full" />
              <div className="w-2 h-1.5 bg-gray-600 rounded-full" />
              <span className="text-gray-500 text-[8px] ml-1">4G</span>
            </div>
            <span className="text-gray-500 text-[10px]">{new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
          </div>

          {/* Écran */}
          <div ref={screenRef} className="bg-black rounded-2xl h-72 p-4 overflow-y-auto font-mono mb-3">
            {!started ? (
              <div className="h-full flex flex-col items-center justify-center gap-4">
                <div className="text-center">
                  <p className="text-green-400 text-xs mb-1">Composez le code USSD</p>
                  <p className="text-white font-black text-2xl">*123#</p>
                  <p className="text-gray-600 text-[9px] mt-1">Appuyez sur Envoyer</p>
                </div>
                <div className="flex gap-2 items-center">
                  <input type="text" value={dialCode} onChange={e => setDialCode(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleDial(); }}
                    placeholder="*123#"
                    className="bg-gray-900 text-green-400 text-sm px-3 py-2 rounded-lg border border-gray-700 w-24 text-center font-mono focus:outline-none focus:border-green-500" />
                  <button onClick={handleDial}
                    className="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition">
                    {simulating ? "..." : "Envoyer"}
                  </button>
                </div>
              </div>
            ) : loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="w-6 h-6 border-2 border-green-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-green-400 text-xs">Connexion serveur...</p>
                </div>
              </div>
            ) : (
              <div className="text-green-400 whitespace-pre-wrap leading-relaxed text-[11px]">
                {displayText}
              </div>
            )}
          </div>

          {/* Saisie */}
          {started && !isEnd && !loading && currentMenu?.input && (
            <div className="flex gap-2 mb-2">
              <input type="text" value={currentInput}
                onChange={e => setCurrentInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleInputSubmit(); }}
                placeholder={currentMenu.input.label + "..."}
                className="flex-1 bg-gray-900 text-white text-xs px-3 py-2 rounded-lg border border-gray-700 focus:outline-none focus:border-green-500 font-mono" />
              <button onClick={handleInputSubmit}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 rounded-lg transition">
                OK
              </button>
            </div>
          )}

          {/* Options rapides */}
          {started && !isEnd && !loading && currentMenu?.options && (
            <div className="grid grid-cols-4 gap-1 mb-2">
              {currentMenu.options.filter(o => o.label !== "0").map(opt => (
                <button key={opt.label} onClick={() => handleOption(opt.next)}
                  className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold py-1.5 rounded-lg transition">
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Clavier */}
          <div className="grid grid-cols-3 gap-1.5">
            {["1","2","3","4","5","6","7","8","9","*","0","#"].map(k => (
              <button key={k}
                onClick={() => {
                  if (!started) { setDialCode(prev => prev + k); }
                  else if (!isEnd && !loading) {
                    if (currentMenu?.input) setCurrentInput(prev => prev + k);
                    else if (currentMenu?.options) {
                      const opt = currentMenu.options.find(o => o.label === k);
                      if (opt) handleOption(opt.next);
                    }
                  }
                }}
                className={`py-3 rounded-xl text-sm font-bold transition ${k === "#" || k === "*" ? "bg-gray-700 text-gray-400 hover:bg-gray-600" : "bg-gray-700 text-white hover:bg-gray-600 active:scale-95"}`}>
                {k}
              </button>
            ))}
          </div>

          {/* Bas */}
          <div className="grid grid-cols-3 gap-2 mt-2">
            <button onClick={handleBack} className="py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition">← Retour</button>
            <button className="py-2.5 bg-green-600 text-white text-sm font-bold rounded-xl">📞</button>
            <button onClick={handleEnd} className="py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition">Fin ✕</button>
          </div>
        </div>

        <div className="mt-3 text-center space-y-1">
          <p className="text-gray-500 text-[10px]">🇸🇳 Fonctionne sans internet · Tous téléphones · Partout au Sénégal</p>
          <p className="text-gray-600 text-[9px]">SunuBot v2.0 · Mémoire M2 IA · Université de Thiès · Adama GAYE</p>
        </div>
      </div>
    </div>
  );
}
