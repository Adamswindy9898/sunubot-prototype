"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Globe, FileText, Building2, Heart, GraduationCap, HelpCircle, Shield, Moon, Sun } from "lucide-react";
import ChatMessage from "@/components/ChatMessage";
import ChatForm, { CitizenInfo, SubmissionResult, QuickSearch, DocumentGuideInfo, SuiviDemande } from "@/components/ChatForm";
import VoiceInput, { TTSButton, TranslationHint } from "@/components/VoiceInput";
import GeoMap from "@/components/GeoMap";
import SatisfactionForm from "@/components/SatisfactionForm";
import Onboarding from "@/components/Onboarding";
import Sidebar from "@/components/Sidebar";
import WelcomeHero from "@/components/WelcomeHero";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  langue?: string;
  tools_used?: string[];
  timestamp: Date;
  confiance?: number;
  mode?: string;
  domaine?: string;
  // Composants interactifs
  component?: "form" | "citizen_info" | "submission_result" | "search" | "doc_choice" | "menu_choice" | "suivi";
  componentData?: Record<string, unknown>;
}

const GUIDE_NINEA = {
  titre: "NINEA — Numéro d'Identification National des Entreprises et Associations",
  utilite: [
    "Obligatoire pour immatriculer une entreprise au Sénégal",
    "Requis pour ouvrir un compte bancaire professionnel",
    "Nécessaire pour effectuer des déclarations fiscales (TVA, IS, patente...)",
    "Indispensable pour signer des contrats avec l'État",
  ],
  utilite_wolof: [
    "War la ngir bind sa entreprise ci Sénégal",
    "Soxor ko ngir ubbi compte bancaire ci liggéey",
    "War la ngir bind déclarations fiscales yi (TVA, IS...)",
    "War la ngir sign contrats ak État bi",
  ],
  delai: "1 à 3 jours ouvrés",
  cout: "Gratuit",
  etapes: [
    { numero: 1, titre: "Remplir le formulaire", description: "Complétez le formulaire électronique avec vos informations personnelles et celles de votre activité." },
    { numero: 2, titre: "Uploader votre CNI", description: "Joignez une copie numérique de votre Carte Nationale d'Identité (format PDF ou image)." },
    { numero: 3, titre: "Soumettre la demande", description: "Envoyez votre dossier. Vous recevrez un numéro de suivi immédiatement." },
    { numero: 4, titre: "Recevoir le NINEA", description: "Le NINEA est délivré sous 1 à 3 jours ouvrés après validation du dossier complet." },
  ],
  pieces_requises: [
    { nom: "Carte Nationale d'Identité (CNI)", nom_wolof: "Kàrt boppam (CNI)", obligatoire: true },
    { nom: "Registre de Commerce (RCCM) si entreprise", nom_wolof: "Registre de commerce (su am entreprise)", obligatoire: false },
    { nom: "Statuts de la société (si personne morale)", nom_wolof: "Statuts société bi", obligatoire: false },
  ],
};

const GUIDE_ETAT_CIVIL: DocumentGuideInfo = {
  titre: "Acte de naissance — État Civil",
  utilite: [
    "Pièce d'identité fondamentale pour tout citoyen sénégalais",
    "Requis pour l'inscription scolaire, le mariage, le passeport",
    "Nécessaire pour les démarches CNSS, DGID et CMU",
  ],
  utilite_wolof: [
    "Papye bu njëkk bu identity ngir nit ku Sénégalais",
    "Soxor ko ngir njang, takk, ak passeport",
    "War la ngir CNSS, DGID ak CMU",
  ],
  delai: "3 à 5 jours ouvrables",
  cout: "200 FCFA (timbre fiscal)",
  etapes: [
    { numero: 1, titre: "Vérifier votre inscription", description: "Entrez votre nom pour vérifier si vous êtes déjà dans les registres d'état civil." },
    { numero: 2, titre: "Remplir le formulaire", description: "Si vous n'êtes pas encore enregistré, complétez le formulaire d'inscription." },
    { numero: 3, titre: "Uploader votre pièce d'identité", description: "Joignez une copie de votre CNI ou passeport en cours de validité." },
    { numero: 4, titre: "Retirer le document", description: "Récupérez votre acte au centre d'état civil de votre commune dans le délai indiqué." },
  ],
  pieces_requises: [
    { nom: "Ancienne pièce d'identité ou passeport", nom_wolof: "Kàrt boppam walla passeport", obligatoire: true },
    { nom: "Ancien acte (si disponible)", nom_wolof: "Kàrt bu yàgg (su am)", obligatoire: false },
    { nom: "Timbre fiscal 200 FCFA", nom_wolof: "Timbre fiscal 200 FCFA", obligatoire: true },
  ],
};

const GUIDE_CNSS: DocumentGuideInfo = {
  titre: "Inscription CNSS — Caisse Nationale de Sécurité Sociale",
  utilite: [
    "Accès aux allocations familiales pour vos enfants",
    "Couverture accident du travail et maladie professionnelle",
    "Droit à la retraite après cotisation",
    "Protection sociale obligatoire pour tout salarié",
  ],
  utilite_wolof: [
    "Jël allocations familiales ngir sa doom yi",
    "Couverture accident ci liggéey",
    "Droit ci retraite gannaaw cotisation",
    "Protection sociale war la ngir liggéeykaat",
  ],
  delai: "15 jours ouvrables",
  cout: "Gratuit",
  etapes: [
    { numero: 1, titre: "Remplir le formulaire", description: "Indiquez votre statut (salarié ou employeur) et vos informations." },
    { numero: 2, titre: "Joindre les pièces", description: "Uploader CNI + contrat de travail (salarié) ou NINEA + RCCM (employeur)." },
    { numero: 3, titre: "Soumettre", description: "Envoyez le dossier. L'employeur peut aussi faire la démarche pour le salarié." },
    { numero: 4, titre: "Recevoir le numéro CNSS", description: "Votre numéro CNSS vous sera attribué sous 15 jours ouvrables." },
  ],
  pieces_requises: [
    { nom: "Carte Nationale d'Identité", nom_wolof: "Kàrt boppam (CNI)", obligatoire: true },
    { nom: "Contrat de travail (si salarié)", nom_wolof: "Contrat liggéey", obligatoire: false },
    { nom: "NINEA + RCCM (si employeur)", nom_wolof: "NINEA + Registre de commerce", obligatoire: false },
  ],
};

const SERVICES = [
  {
    icon: FileText,
    label_fr: "Etat Civil",
    label_wo: "Kart yi",
    color: "from-blue-500 to-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-700",
    shortcuts_fr: [
      { label: "S'inscrire", message: "Je veux m'inscrire" },
      { label: "Acte de naissance", message: "Je veux mon acte de naissance" },
      { label: "Acte de mariage", message: "Je veux mon acte de mariage" },
      { label: "Renouveler ma CNI", message: "Je veux renouveler ma carte d'identite" },
      { label: "Suivre ma demande", message: "Suivre ma demande" },
    ],
    shortcuts_wo: [
      { label: "Bind", message: "Dama begg bind" },
      { label: "Kart becceg", message: "Dama begg sama kart becceg" },
      { label: "Kart takk", message: "Dama begg sama kart takk" },
      { label: "Renouveler CNI", message: "Dama begg renouveler sama kart boppam" },
      { label: "Topp demande", message: "Dama begg topp sama demande" },
    ],
  },
  {
    icon: Building2,
    label_fr: "NINEA — Registre commerce",
    label_wo: "NINEA (Bind entreprise)",
    color: "from-amber-500 to-orange-500",
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-700",
    shortcuts_fr: [
      { label: "Obtenir mon NINEA", message: "Je veux obtenir un NINEA pour mon entreprise" },
      { label: "Consulter mon NINEA", message: "Je veux consulter mon NINEA" },
    ],
    shortcuts_wo: [
      { label: "Laaj NINEA", message: "Dama begg NINEA ngir sama entreprise" },
      { label: "Seetal sama NINEA", message: "Dama begg seetal sama NINEA" },
    ],
  },
  {
    icon: Building2,
    label_fr: "Impots / DGID",
    label_wo: "Wàll / DGID",
    color: "from-orange-600 to-red-500",
    bg: "bg-orange-50",
    border: "border-orange-200",
    text: "text-orange-700",
    shortcuts_fr: [
      { label: "Payer mes impots", message: "Comment payer mes impots a la DGID ?" },
      { label: "Declaration TVA", message: "Je veux faire ma declaration TVA" },
      { label: "Mon centre fiscal", message: "Ou se trouve mon centre fiscal ?" },
      { label: "Situation fiscale", message: "Je veux verifier ma situation fiscale" },
    ],
    shortcuts_wo: [
      { label: "Fey wall bi", message: "Naka laa feyee sama wall ci DGID ?" },
      { label: "Declaration TVA", message: "Dama begg def sama declaration TVA" },
      { label: "Centre fiscal", message: "Fan la centre fiscal bi nekk ?" },
    ],
  },
  {
    icon: Heart,
    label_fr: "CNSS",
    label_wo: "CNSS (Securite sociale)",
    color: "from-red-500 to-pink-500",
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-700",
    shortcuts_fr: [
      { label: "Inscription CNSS", message: "Je veux m'inscrire a la CNSS" },
      { label: "Consulter mon compte", message: "Je veux consulter mon compte CNSS" },
      { label: "Allocations familiales", message: "Comment obtenir les allocations familiales ?" },
    ],
    shortcuts_wo: [
      { label: "Bind ci CNSS", message: "Dama begg bind ci CNSS" },
      { label: "Seetal sama compte", message: "Dama begg seetal sama compte CNSS" },
      { label: "Allocations", message: "Naka laa am allocations familiales?" },
    ],
  },
  {
    icon: GraduationCap,
    label_fr: "Education",
    label_wo: "Njang",
    color: "from-green-500 to-emerald-500",
    bg: "bg-green-50",
    border: "border-green-200",
    text: "text-green-700",
    shortcuts_fr: [
      { label: "Demande de bourse", message: "Je veux m'inscrire pour une bourse d'etudes" },
      { label: "Consulter ma bourse", message: "Je veux consulter ma bourse" },
    ],
    shortcuts_wo: [
      { label: "Laaj bourse", message: "Dama begg bourse njang" },
      { label: "Seetal sama bourse", message: "Dama begg seetal sama bourse" },
    ],
  },
  {
    icon: HelpCircle,
    label_fr: "Sante / CMU",
    label_wo: "Wer gi / CMU",
    color: "from-purple-500 to-purple-600",
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-700",
    shortcuts_fr: [
      { label: "Inscription CMU", message: "Je veux m'inscrire a la CMU" },
      { label: "Consulter ma carte", message: "Je veux consulter ma carte CMU" },
    ],
    shortcuts_wo: [
      { label: "Bind ci CMU", message: "Dama begg bind ci CMU" },
      { label: "Seetal sama kart CMU", message: "Dama begg seetal sama kart CMU" },
    ],
  },
];

// Traductions de l'interface
const UI_TEXT = {
  fr: {
    welcome: "Bienvenue sur SunuBot !",
    subtitle: "Votre assistant administratif multilingue",
    online: "En ligne - Francais / Wolof",
    placeholder: "Ecrivez votre message...",
    thinking: "SunuBot reflechit...",
    menu: "Menu principal",
    footer: "SunuBot - Assistant Administratif Multilingue (FR/Wolof) - Memoire M2 IA - Universite de Thies",
    hint: "Cliquez sur un raccourci ou ecrivez votre question ci-dessous",
    pieces: "Pieces requises",
    cout: "Cout",
    suivi: "Suivi demande",
    merci: "Merci",
    vocal: "Message vocal (bientot disponible)",
    wolof_section: "Parlez en wolof",
    wolof_desc: "Le bot comprend aussi le wolof !",
  },
  wo: {
    welcome: "Dalal jaamm ci SunuBot !",
    subtitle: "Sa ndimbalkat ci yoon wi - Wolof ak Francais",
    online: "Ngi ci ligne - Wolof / Francais",
    placeholder: "Bind sa laaj fii...",
    thinking: "SunuBot ngi xalaat...",
    menu: "Menu bu njekk",
    footer: "SunuBot - Ndimbalkat ci yoon wi (Wolof/FR) - Memoire M2 IA - Universite Thies",
    hint: "Teral ci raccourci walla bind sa laaj ci suuf",
    pieces: "Papye yi",
    cout: "Naata lay jar",
    suivi: "Topp demande",
    merci: "Jereejef",
    vocal: "Wax ak baat (dinaa am)",
    wolof_section: "Wax ci Francais",
    wolof_desc: "Bot bi degg na Francais itam !",
  },
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [showServices, setShowServices] = useState(true);
  const [selectedLang, setSelectedLang] = useState<"auto" | "wolof" | "francais">("auto");
  const [currentLangue, setCurrentLangue] = useState<string>("francais");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const PLACEHOLDERS_FR = [
    "Je veux mon acte de naissance...",
    "Comment obtenir un NINEA ?",
    "Dama begg bind ci CNSS...",
    "Suivre ma demande DEM-2024-001...",
    "Comment payer mes impôts à la DGID ?",
    "Je veux une bourse d'études...",
  ];
  const PLACEHOLDERS_WO = [
    "Dama begg sama kart becceg...",
    "Naka laa bind ci CNSS ?",
    "Lan mooy NINEA ?",
    "Dama begg topp sama demande...",
    "Naka laa feyee sama wall ci DGID ?",
    "Dama bëgg bourse njang...",
  ];

  useEffect(() => {
    if (messages.length > 0) return;
    const total = PLACEHOLDERS_FR.length;
    const timer = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % total);
    }, 3000);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  const [showMap, setShowMap] = useState(false);
  const [showSatisfaction, setShowSatisfaction] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [nlpMode, setNlpMode] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("sunubot-dark");
    if (saved === "true") setDarkMode(true);
  }, []);

  useEffect(() => {
    fetch("/api/health").then(r => r.json()).then(d => {
      const detail = d?.services?.nlp?.detail;
      if (detail) setNlpMode(detail);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem("sunubot-dark", String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("chat-input")?.focus();
      }
      if (e.key === "Escape") {
        setInput("");
        (document.activeElement as HTMLElement)?.blur();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const addAssistantMessage = (content: string, extra?: Partial<Message>) => {
    const msg: Message = {
      id: Date.now().toString() + Math.random(),
      role: "assistant",
      content,
      timestamp: new Date(),
      langue: currentLangue,
      ...extra,
    };
    setMessages((prev) => [...prev, msg]);
    return msg;
  };

  const handleServiceInscription = async (service: string, data: Record<string, string>) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "inscrire", service, donnees: data }),
      });
      const result = await res.json();

      if (result.success) {
        const d = result.data;
        const isWolof = currentLangue === "wolof";

        // Si c'est une déclaration fiscale → afficher le paiement simulé
        if (data.type_declaration) {
          const txnId = `TXN-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
          const montant = data.montant_ca ? `${Math.round(parseInt(data.montant_ca) * 0.18).toLocaleString()} FCFA` : "Calculé";
          const modePaiement = data.activite || "Orange Money";

          addAssistantMessage(
            isWolof
              ? `✅ **Sa déclaration bind na ci jamm !**\n\n📋 Type : ${data.type_declaration}\n📅 Periode : ${data.periode || "—"}\n💰 Montant TVA : **${montant}**\n\n---\n\n💳 **Paiement simulé**\nMode : ${modePaiement}\nTransaction : **${txnId}**\nStatut : ✅ Payé (simulation)\n\n📧 Récépissé yonnee na ci email.\n📱 Confirmation WhatsApp yonnee na.\n\n_Seetal sa espace personnel ngir topp._`
              : `✅ **Votre déclaration a été enregistrée avec succès !**\n\n📋 Type : ${data.type_declaration}\n📅 Période : ${data.periode || "—"}\n💰 Montant dû (TVA 18%) : **${montant}**\n\n---\n\n💳 **Paiement simulé**\nMode : ${modePaiement}\nN° transaction : **${txnId}**\nStatut : ✅ Payé (simulation)\n\n📧 Récépissé envoyé par email.\n📱 Confirmation WhatsApp envoyée.\n\n_Consultez votre espace personnel pour le suivi._`,
            {
              tools_used: ["declaration_fiscale", "simuler_paiement", "generer_recepisse"],
              component: "submission_result",
              componentData: {
                numero_suivi: txnId,
                delai: "Immédiat",
                lieu_retrait: "Centre fiscal DGID (ou téléchargement en ligne)",
                telephone: data.telephone || "",
                pdfData: {
                  type: `Déclaration ${data.type_declaration}`,
                  service: "DGID",
                  nom: data.nom || "",
                  prenom: data.prenom || "",
                  telephone: data.telephone,
                  details: { periode: data.periode || "", montant, transaction: txnId, ninea: data.ninea || "" },
                },
              },
            }
          );
          setIsLoading(false);
          return;
        }

        const labels: Record<string, { fr: string; wo: string; numField: string }> = {
          dgid: { fr: "Inscription DGID reussie ! Votre NINEA est", wo: "Inscription ci DGID jot na! Sa NINEA mooy", numField: "ninea" },
          cnss: { fr: "Inscription CNSS reussie ! Votre numero est", wo: "Inscription ci CNSS jot na! Sa numero mooy", numField: "numero_cnss" },
          bourse: { fr: "Demande de bourse enregistree ! Votre numero est", wo: "Sa demande bourse bind na! Sa numero mooy", numField: "numero_bourse" },
          cmu: { fr: "Inscription CMU reussie ! Votre numero est", wo: "Inscription ci CMU jot na! Sa numero mooy", numField: "numero_cmu" },
        };
        const lbl = labels[service];
        const numero = d[lbl.numField];

        const serviceTypeLabels: Record<string, string> = {
          dgid: "Immatriculation NINEA", cnss: "Inscription CNSS",
          bourse: "Demande de bourse d'études", cmu: "Inscription CMU",
        };

        // Notification automatique WhatsApp/SMS
        if (data.telephone) {
          fetch("/api/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              destinataire: { nom: d.nom, prenom: d.prenom, telephone: data.telephone },
              type: "confirmation_demande",
              reference: numero,
              service: serviceTypeLabels[service] || service,
              langue: currentLangue,
            }),
          }).catch(() => {});
        }

        // Message 1 : succès + récépissé
        addAssistantMessage(
          isWolof
            ? `${lbl.wo} : **${numero}**\n\nTur : ${d.prenom} ${d.nom}\n\n✅ Demande sauvegardée.\n📧 Email de confirmation yonnee na.\n📱 WhatsApp notification yonnee na.`
            : `${lbl.fr} : **${numero}**\n\nNom : ${d.prenom} ${d.nom}\n\n✅ Demande enregistrée dans votre espace personnel.\n📧 Email de confirmation envoyé.\n📱 Notification WhatsApp envoyée.`,
          {
            tools_used: [`inscrire_${service}`, `generer_numero`],
            component: "submission_result",
            componentData: {
              numero_suivi: numero,
              delai: service === "cnss" ? "15 jours ouvrables" : service === "bourse" ? "30 jours" : "3 à 7 jours",
              lieu_retrait: service === "cnss" ? "Agence CNSS de votre région" : service === "bourse" ? "Ministère de l'Éducation" : service === "cmu" ? "Mutuelle de santé locale" : "Centre fiscal DGID",
              telephone: d.telephone || "",
              pdfData: {
                type: serviceTypeLabels[service] || service,
                service: service === "dgid" ? "NINEA" : service.toUpperCase(),
                nom: d.nom || "",
                prenom: d.prenom || "",
                telephone: d.telephone,
                details: { reference: numero, activite: d.activite || d.secteur || d.filiere || d.type_menage || "" },
              },
            },
          }
        );

        // Message 2 : menu principal
        setTimeout(() => {
          addAssistantMessage(
            isWolof
              ? "🏠 **Lan la bëgg def leegi ?** Teral ci bouton yi :"
              : "🏠 **Que souhaitez-vous faire maintenant ?** Cliquez sur votre choix :",
            {
              tools_used: ["menu_principal"],
              component: "menu_choice",
              componentData: {
                items: isWolof
                  ? [
                      { icon: "📋", label: "Laaj yeneen document", msg: "Je veux mon acte de naissance" },
                      { icon: "🔍", label: "Seetal sa demande", msg: "Je veux suivre ma demande" },
                      { icon: "📊", label: "Xam sa situation", msg: "Je veux consulter mon dossier" },
                      { icon: "✍️", label: "Bind ci yeneen service", msg: "Je veux m'inscrire" },
                    ]
                  : [
                      { icon: "📋", label: "Demander un document", msg: "Je veux mon acte de naissance" },
                      { icon: "🔍", label: "Suivre ma demande", msg: "Je veux suivre ma demande" },
                      { icon: "📊", label: "Consulter mon dossier", msg: "Je veux consulter mon dossier" },
                      { icon: "✍️", label: "S'inscrire à un service", msg: "Je veux m'inscrire" },
                    ],
              },
            }
          );
        }, 800);
      } else {
        addAssistantMessage(result.error || "Erreur lors de l'inscription.");
      }
    } catch {
      addAssistantMessage("Erreur de connexion. Veuillez reessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConsulterNumero = async (numero: string) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rechercher_numero", query: numero }),
      });
      const result = await res.json();

      if (result.found) {
        const d = result.data;
        const isWolof = currentLangue === "wolof";
        let info = "";

        if (result.type === "dgid") {
          info = isWolof
            ? `**NINEA / DGID — Sa informations yi :**\n\n> Ce numero (NIN-...) correspond a un NINEA d'entreprise, pas a une bourse ou un compte CNSS.\n\nNINEA : ${d.ninea}\nTur : ${d.prenom} ${d.nom}\nActivite : ${d.activite}\nRegime : ${d.regime_fiscal}\nCentre fiscal : ${d.centre_fiscal}\nStatut : ${d.statut}\nChiffre d'affaires : ${d.chiffre_affaires}`
            : `**NINEA / DGID — Vos informations :**\n\n> Ce numero (NIN-...) est un **NINEA d'entreprise** (Direction des Impots). Si vous cherchez votre bourse, votre numero commence par **BRS-**. Si c'est votre CNSS, il commence par **CSS-**.\n\nNINEA : ${d.ninea}\nNom : ${d.prenom} ${d.nom}\nActivite : ${d.activite}\nRegime fiscal : ${d.regime_fiscal}\nCentre fiscal : ${d.centre_fiscal}\nStatut : ${d.statut}\nChiffre d'affaires : ${d.chiffre_affaires}`;
        } else if (result.type === "cnss") {
          info = isWolof
            ? `**CNSS — Sa informations yi :**\n\nNumero : ${d.numero_cnss}\nTur : ${d.prenom} ${d.nom}\nType : ${d.type}\nSecteur : ${d.secteur}\nStatut : ${d.statut}\nPrestations : ${d.prestations.join(", ")}`
            : `**CNSS — Vos informations :**\n\nNumero : ${d.numero_cnss}\nNom : ${d.prenom} ${d.nom}\nType : ${d.type}\nSecteur : ${d.secteur}\nStatut : ${d.statut}\nPrestations : ${d.prestations.join(", ")}`;
        } else if (result.type === "bourse") {
          info = isWolof
            ? `**Bourse — Sa informations yi :**\n\nNumero : ${d.numero_bourse}\nTur : ${d.prenom} ${d.nom}\nUniversite : ${d.universite}\nFiliere : ${d.filiere}\nNiveau : ${d.niveau}\nMontant : ${d.montant_mensuel}/weer\nStatut : ${d.statut}`
            : `**Bourse — Vos informations :**\n\nNumero : ${d.numero_bourse}\nNom : ${d.prenom} ${d.nom}\nUniversite : ${d.universite}\nFiliere : ${d.filiere}\nNiveau : ${d.niveau}\nMontant : ${d.montant_mensuel}/mois\nStatut : ${d.statut}`;
        } else if (result.type === "cmu") {
          info = isWolof
            ? `**CMU — Sa informations yi :**\n\nNumero : ${d.numero_cmu}\nTur : ${d.prenom} ${d.nom}\nType : ${d.type_menage}\nMembres : ${d.membres_couverts}\nMutuelle : ${d.mutuelle}\nCotisation : ${d.cotisation_annuelle}/at\nStatut : ${d.statut}`
            : `**CMU — Vos informations :**\n\nNumero : ${d.numero_cmu}\nNom : ${d.prenom} ${d.nom}\nType : ${d.type_menage}\nMembres couverts : ${d.membres_couverts}\nMutuelle : ${d.mutuelle}\nCotisation : ${d.cotisation_annuelle}/an\nStatut : ${d.statut}`;
        }

        addAssistantMessage(info, { tools_used: [`consulter_${result.type}`, "get_informations"] });
      } else {
        const isWolof = currentLangue === "wolof";
        addAssistantMessage(
          isWolof
            ? "Gisuma numero bii ci systeme bi. Seetal ndax bind nga ko bu baax."
            : "Ce numero n'a pas ete trouve dans le systeme. Verifiez qu'il est correct.",
          { tools_used: ["rechercher_numero"] }
        );
      }
    } catch {
      addAssistantMessage("Erreur de connexion.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInscription = async (data: Record<string, string>) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/inscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();

      if (result.success) {
        const c = result.citoyen;
        const isWolof = currentLangue === "wolof";
        // Message 1 : confirmation inscription
        addAssistantMessage(
          isWolof
            ? `✅ **Inscription jot na!**\n\nNumero acte : **${c.numero_acte}**\nTur : ${c.prenom} ${c.nom}\nFu juddu : ${c.lieu_naissance}`
            : `✅ **Inscription réussie !**\n\nNuméro d'acte : **${c.numero_acte}**\nNom : ${c.prenom} ${c.nom}\nLieu de naissance : ${c.lieu_naissance}`,
          { tools_used: ["inscrire_citoyen", "generer_numero_acte"] }
        );
        // Message 2 : menu choix document (après délai court)
        setTimeout(() => {
          addAssistantMessage(
            isWolof
              ? "📋 **Lan mooy document bi bëgg nga laaj ?** Teral ci bouton yi :"
              : "📋 **Quel document souhaitez-vous demander ?** Cliquez sur votre choix :",
            {
              langue: isWolof ? "wolof" : "francais",
              tools_used: ["get_documents_disponibles"],
              component: "menu_choice",
              componentData: {
                items: isWolof
                  ? [
                      { icon: "📄", label: "Kàrt bëccëg", msg: "Kàrt bëccëg" },
                      { icon: "💍", label: "Kàrt takk", msg: "Kàrt takk" },
                      { icon: "🕊️", label: "Kàrt dee", msg: "Kàrt dee" },
                      { icon: "🇸🇳", label: "Certificat nationalité", msg: "Certificat nationalité" },
                    ]
                  : [
                      { icon: "📄", label: "Acte de naissance", msg: "Acte de naissance" },
                      { icon: "💍", label: "Acte de mariage", msg: "Acte de mariage" },
                      { icon: "🕊️", label: "Acte de décès", msg: "Acte de décès" },
                      { icon: "🇸🇳", label: "Certificat de nationalité", msg: "Certificat de nationalité" },
                    ],
              },
            }
          );
        }, 500);
      } else if (result.error === "Ce citoyen est deja enregistre") {
        const c = result.citoyen;
        const isWolof = currentLangue === "wolof";
        // Message 1 : déjà enregistré
        addAssistantMessage(
          isWolof
            ? `ℹ️ **Yaa ngi ci registre bi !**\n\nNumero acte : **${c.numero_acte}**\nTur : ${c.prenom} ${c.nom}`
            : `ℹ️ **Vous êtes déjà enregistré !**\n\nNuméro d'acte : **${c.numero_acte}**\nNom : ${c.prenom} ${c.nom}`,
          { tools_used: ["rechercher_citoyen"] }
        );
        // Message 2 : menu choix document
        setTimeout(() => {
          addAssistantMessage(
            isWolof
              ? "📋 **Lan mooy document bi bëgg nga laaj ?** Teral ci bouton yi :"
              : "📋 **Quel document souhaitez-vous demander ?** Cliquez sur votre choix :",
            {
              langue: isWolof ? "wolof" : "francais",
              tools_used: ["get_documents_disponibles"],
              component: "menu_choice",
              componentData: {
                items: isWolof
                  ? [
                      { icon: "📄", label: "Kàrt bëccëg", msg: "Kàrt bëccëg" },
                      { icon: "💍", label: "Kàrt takk", msg: "Kàrt takk" },
                      { icon: "🕊️", label: "Kàrt dee", msg: "Kàrt dee" },
                      { icon: "🇸🇳", label: "Certificat nationalité", msg: "Certificat nationalité" },
                    ]
                  : [
                      { icon: "📄", label: "Acte de naissance", msg: "Acte de naissance" },
                      { icon: "💍", label: "Acte de mariage", msg: "Acte de mariage" },
                      { icon: "🕊️", label: "Acte de décès", msg: "Acte de décès" },
                      { icon: "🇸🇳", label: "Certificat de nationalité", msg: "Certificat de nationalité" },
                    ],
              },
            }
          );
        }, 500);
      } else {
        addAssistantMessage(result.error || "Erreur lors de l'inscription.");
      }
    } catch {
      addAssistantMessage("Erreur de connexion. Veuillez reessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchCitoyen = async (query: string) => {
    // Verifier si c'est un numero de service
    if (query.match(/^(NIN|CSS|BRS|CMU)-/i)) {
      await handleConsulterNumero(query);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/citoyen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();

      if (data.found && data.citoyens.length > 0) {
        const citoyen = data.citoyens[0];
        const isWolof = currentLangue === "wolof";

        addAssistantMessage(
          isWolof
            ? `Gis naa sa informations yi ci registre bi! Kart bi ${citoyen.numero_acte}.`
            : `J'ai trouve vos informations dans les registres ! Votre acte porte le numero ${citoyen.numero_acte}.`,
          {
            tools_used: ["rechercher_citoyen", "get_acte_naissance"],
            component: "citizen_info",
            componentData: {
              citoyen,
              delai: "1 jour ouvrable",
              showConfirm: true,
            },
          }
        );
      } else {
        const isWolof = currentLangue === "wolof";
        addAssistantMessage(
          isWolof
            ? `Gisuma sa tur ci registre bi. War nga **bind** ci systeme bi gannaaw bu ngay man a laaj sa kart yi.\n\nBind "Dama begg bind" walla teral ci bouton "Bind (S'inscrire)" ngir tambali.`
            : `Je n'ai pas trouve votre nom dans les registres. Vous devez d'abord **vous inscrire** dans le systeme avant de pouvoir demander des documents.\n\nEcrivez "Je veux m'inscrire" ou cliquez sur le bouton "S'inscrire".`,
          {
            tools_used: ["rechercher_citoyen"],
          }
        );
      }
    } catch {
      addAssistantMessage("Desole, une erreur est survenue lors de la recherche.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = async (data: Record<string, string>) => {
    // Si le formulaire contient nom_pere → afficher carte de vérification avant soumission
    if (data.nom_pere) {
      const isWolof = currentLangue === "wolof";
      addAssistantMessage(
        isWolof
          ? "👁️ **Seetal sa informations yi gannaaw bu ngay yonnee :**"
          : "👁️ **Vérifiez vos informations avant de soumettre :**",
        {
          tools_used: ["verifier_informations"],
          component: "citizen_info",
          componentData: {
            citoyen: {
              nom: data.nom?.toUpperCase(),
              prenom: data.prenom,
              date_naissance: data.date_naissance,
              lieu_naissance: data.lieu_naissance,
              nom_pere: data.nom_pere,
              nom_mere: data.nom_mere,
              telephone: data.telephone,
              numero_acte: "—",
              commune: data.lieu_naissance,
              centre_etat_civil: `Centre d'État Civil de ${data.lieu_naissance}`,
            },
            showConfirm: true,
            typeDocument: "inscription",
            formDataToSubmit: data,
          },
        }
      );
      setIsLoading(false);
      return;
    }

    // Si le formulaire contient ancienne_cni → Renouvellement CNI
    if (data.ancienne_cni) {
      await handleServiceInscription("dgid", { ...data, activite: "Renouvellement CNI", type: "personne_physique", adresse: data.adresse || "" });
      return;
    }

    // Si le formulaire contient type_declaration → Déclaration fiscale DGID
    if (data.type_declaration) {
      await handleServiceInscription("dgid", { ...data, activite: `Déclaration ${data.type_declaration}`, type: "personne_physique", adresse: "" });
      return;
    }

    // Si le formulaire contient activite → DGID (NINEA)
    if (data.activite) {
      await handleServiceInscription("dgid", data);
      return;
    }

    // Si le formulaire contient secteur (et pas activite) → CNSS
    if (data.secteur) {
      await handleServiceInscription("cnss", data);
      return;
    }

    // Si le formulaire contient universite → Bourse
    if (data.universite) {
      await handleServiceInscription("bourse", data);
      return;
    }

    // Si le formulaire contient type_menage → CMU
    if (data.type_menage) {
      await handleServiceInscription("cmu", { ...data, membres_couverts: parseInt(data.membres_couverts) || 1 } as unknown as Record<string, string>);
      return;
    }

    // Sinon c'est une demande de document
    // Récupérer le type de document depuis le dernier formulaire affiché
    const lastFormMsg = [...messages].reverse().find(m => m.componentData?.typeDocument);
    const typeDocumentDemande = (lastFormMsg?.componentData?.typeDocument as string) || "acte_naissance";

    // Afficher carte de vérification avant soumission
    const isWolofVerif = currentLangue === "wolof";
    addAssistantMessage(
      isWolofVerif
        ? "👁️ **Seetal sa informations yi gannaaw bu ngay yonnee :**"
        : "👁️ **Vérifiez vos informations avant de soumettre :**",
      {
        tools_used: ["verifier_informations"],
        component: "citizen_info",
        componentData: {
          citoyen: {
            nom: data.nom?.toUpperCase() || "",
            prenom: data.prenom || "",
            date_naissance: data.date_naissance || "",
            lieu_naissance: data.lieu_naissance || "",
            nom_pere: "—",
            nom_mere: "—",
            telephone: data.telephone || "",
            numero_acte: "—",
            commune: data.lieu_naissance || "",
            centre_etat_civil: `Centre d'État Civil de ${data.lieu_naissance || "votre commune"}`,
          },
          showConfirm: true,
          typeDocument: typeDocumentDemande,
          isInscription: false,
          formDataToSubmit: data,
          motif: data.motif || "",
        },
      }
    );
    setIsLoading(false);
  };

  const handleConfirmDemande = async (citoyen: Record<string, unknown>) => {
    // Récupérer le dernier message avec carte de vérification
    const lastMsg = [...messages].reverse().find(m => m.component === "citizen_info" && m.componentData?.showConfirm);

    // Cas 1 : confirmation d'une INSCRIPTION état civil
    if (lastMsg?.componentData?.typeDocument === "inscription" && lastMsg?.componentData?.formDataToSubmit) {
      await handleInscription(lastMsg.componentData.formDataToSubmit as Record<string, string>);
      return;
    }

    // Cas 2 : confirmation d'une DEMANDE de document — utiliser formDataToSubmit
    const formData = lastMsg?.componentData?.formDataToSubmit as Record<string, string> | undefined;
    const typeDocument = (lastMsg?.componentData?.typeDocument as string) || "acte_naissance";
    const typeLabels: Record<string, string> = {
      acte_naissance: "Demande d'acte de naissance",
      acte_mariage: "Demande d'acte de mariage",
      acte_deces: "Demande d'acte de décès",
      certificat_nationalite: "Demande de certificat de nationalité",
    };

    setIsLoading(true);
    try {
      const res = await fetch("/api/formulaire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "soumettre",
          nom: formData?.nom || citoyen.nom,
          prenom: formData?.prenom || citoyen.prenom,
          type_document: typeDocument,
          donnees: formData || { motif: "Demande standard", copies: "1" },
        }),
      });
      const result = await res.json();

      if (result.success) {
        const isWolof = currentLangue === "wolof";
        const reference = result.demande.numero_suivi;

        const typeLabel = typeLabels[typeDocument] || "Demande de document";

        // Notification automatique WhatsApp/SMS si téléphone fourni
        const telephone = formData?.telephone || String(citoyen.telephone || "");
        const emailContact = formData?.email || String(citoyen.email || "");
        if (telephone || emailContact) {
          fetch("/api/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              destinataire: {
                nom: String(citoyen.nom || formData?.nom || ""),
                prenom: String(citoyen.prenom || formData?.prenom || ""),
                telephone,
                email: emailContact,
              },
              type: "confirmation_demande",
              reference,
              service: typeLabel,
              langue: currentLangue,
            }),
          }).catch(() => {});
        }

        // Message 1 : succès + récépissé téléchargeable
        addAssistantMessage(
          isWolof
            ? `✅ **Sa demande bind na ci jamm !**\n\nNumero : **${reference}**\nDelai : ${result.demande.delai}\n\n${telephone ? `📱 **SMS/WhatsApp yonnee na ci ${telephone}**\n` : ""}💡 _Télécharger sa récépissé ci kanam._`
            : `✅ **Demande enregistrée avec succès !**\n\nNuméro : **${reference}**\nDélai : ${result.demande.delai}\n\n${telephone ? `📱 **SMS/WhatsApp envoyé au ${telephone}**\n` : ""}💡 _Téléchargez votre récépissé ci-dessous._`,
          {
            tools_used: ["soumettre_formulaire", "generer_recepisse", "notifier_citoyen"],
            component: "submission_result",
            componentData: {
              numero_suivi: reference,
              delai: result.demande.delai,
              lieu_retrait: result.demande.lieu_retrait,
              telephone: formData?.telephone || String(citoyen.telephone || ""),
              pdfData: {
                type: typeLabel,
                service: "ETAT_CIVIL",
                nom: String(citoyen.nom || ""),
                prenom: String(citoyen.prenom || ""),
                telephone: formData?.telephone || String(citoyen.telephone || ""),
                details: { lieu_naissance: String(citoyen.lieu_naissance || ""), date_naissance: String(citoyen.date_naissance || "") },
              },
            },
          }
        );

        // Message 2 : menu principal après délai
        setTimeout(() => {
          addAssistantMessage(
            isWolof
              ? "🏠 **Lan la bëgg def leegi ?** Teral ci bouton yi :"
              : "🏠 **Que souhaitez-vous faire maintenant ?** Cliquez sur votre choix :",
            {
              tools_used: ["menu_principal"],
              component: "menu_choice",
              componentData: {
                items: isWolof
                  ? [
                      { icon: "📋", label: "Laaj yeneen document", msg: "Je veux mon acte de naissance" },
                      { icon: "🔍", label: "Seetal sa demande", msg: "Je veux suivre ma demande" },
                      { icon: "📊", label: "Xam sa situation", msg: "Je veux consulter mon dossier" },
                      { icon: "✍️", label: "Bind ci yeneen service", msg: "Je veux m'inscrire" },
                    ]
                  : [
                      { icon: "📋", label: "Demander un document", msg: "Je veux mon acte de naissance" },
                      { icon: "🔍", label: "Suivre ma demande", msg: "Je veux suivre ma demande" },
                      { icon: "📊", label: "Consulter mon dossier", msg: "Je veux consulter mon dossier" },
                      { icon: "✍️", label: "S'inscrire à un service", msg: "Je veux m'inscrire" },
                    ],
              },
            }
          );
        }, 800);
      }
    } catch {
      addAssistantMessage("Erreur lors de la soumission.");
    } finally {
      setIsLoading(false);
    }
  };

  // Normalisation des erreurs courantes en wolof pour la detection d'intentions
  const normaliserWolof = (texte: string): string => {
    const expressions: Record<string, string> = {
      "dama beugue": "dama begg", "dameu beugue": "dama begg",
      "dama beugg": "dama begg", "dama begue": "dama begg",
      "beugue keuyit": "begg kayit", "beugue kayit": "begg kayit",
      "beugue kart": "begg kart", "beugg keuyit": "begg kayit",
      "sama keuyit": "sama kayit", "sam keuyit": "sama kayit",
      "nandef": "na nga def", "nanga def": "na nga def", "nan ga def": "na nga def",
      "toop sam demande": "topp sama demande", "top sama demande": "topp sama demande",
    };
    const mots: Record<string, string> = {
      "beugue": "begg", "beugg": "begg", "begue": "begg", "beg": "begg", "bég": "begg", "beegg": "begg",
      "keuyit": "kayit", "keyit": "kayit", "kahit": "kayit", "kéyit": "kayit",
      "bnd": "bind", "bine": "bind", "bnid": "bind",
      "sam": "sama", "samm": "sama",
      "dameu": "dama", "damm": "dama",
      "kar": "kart", "carte": "kart", "cart": "kart",
      "dimbal": "ndimbal", "nimbal": "ndimbal",
      "toop": "topp", "toupe": "topp",
      "setal": "seetal", "seetl": "seetal",
      "niang": "njang", "njank": "njang",
      "jerejef": "jereejef", "jerjeef": "jereejef", "jéréjéf": "jereejef",
      "beceg": "becceg", "beseg": "becceg",
      "feye": "fey", "féy": "fey",
      "wakh": "wax", "wakhe": "wax",
      "kham": "xam", "djokh": "jox", "djox": "jox",
    };
    let normalise = texte.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    for (const [erreur, correct] of Object.entries(expressions)) {
      normalise = normalise.replace(new RegExp(erreur, "gi"), correct);
    }
    const words = normalise.split(/\s+/);
    normalise = words.map(w => {
      const clean = w.replace(/[.,!?;:]$/, "");
      const suffix = w.slice(clean.length);
      return (mots[clean] || clean) + suffix;
    }).join(" ");
    return normalise;
  };

  const sendMessage = async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setLoadingStep(0);
    setShowServices(false);

    // Progression des étapes du pipeline NLP
    setTimeout(() => setLoadingStep(1), 400);
    setTimeout(() => setLoadingStep(2), 900);
    setTimeout(() => setLoadingStep(3), 1500);

    // Détection des réponses numériques (ex: "1", "option 2", "le 3", "je prends le 4")
    const numMatch = messageText.match(/^(?:option\s*|le\s*|choix\s*|numero\s*)?(\d)$/i) ||
                     messageText.match(/^(?:je\s+(?:veux|prends?|choisis?)\s*(?:l[ea']?\s*)?)?(?:option\s*|le\s*|choix\s*)?(\d)$/i);
    if (numMatch) {
      const choix = parseInt(numMatch[1] || numMatch[2]);
      const lastBotMsg = [...messages].reverse().find(m => m.role === "assistant");
      if (lastBotMsg?.content) {
        // Extraire automatiquement les options numérotées du dernier message
        const options: string[] = [];
        let match;
        const regexWithDash = /(?:^|\n)\s*\d+\.\s*\*{0,2}(.+?)\*{0,2}\s*(?:—|–|-|:)/gm;
        while ((match = regexWithDash.exec(lastBotMsg.content)) !== null) {
          options.push(match[1].replace(/\*+/g, "").trim());
        }
        if (options.length === 0) {
          const regexBold = /(?:^|\n)\s*\d+\.\s*\*\*(.+?)\*\*/gm;
          while ((match = regexBold.exec(lastBotMsg.content)) !== null) {
            options.push(match[1].trim());
          }
        }
        if (options.length === 0) {
          const regexSimple = /(?:^|\n)\s*\d+\.\s+(.+?)(?:\n|$)/gm;
          while ((match = regexSimple.exec(lastBotMsg.content)) !== null) {
            options.push(match[1].replace(/\*+/g, "").trim());
          }
        }

        if (choix >= 1 && choix <= options.length) {
          const selectedOption = options[choix - 1];
          // Ajouter le choix comme message utilisateur visible puis relancer
          const choixMsg: Message = {
            id: Date.now().toString() + "choice",
            role: "user",
            content: selectedOption,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, choixMsg]);
          setIsLoading(false);
          // Petit délai pour que le state se mette à jour avant le prochain sendMessage
          setTimeout(() => sendMessage(selectedOption), 100);
          return;
        }
      }
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: messageText, langue_forcee: selectedLang !== "auto" ? selectedLang : undefined }),
      });

      const data = await res.json();
      // Si l'utilisateur a choisi manuellement une langue, on la respecte
      const langue = selectedLang !== "auto" ? selectedLang : (data.langue || "francais");
      setCurrentLangue(langue);

      // Mettre a jour la langue du message utilisateur
      setMessages((prev) =>
        prev.map((m) =>
          m.id === userMessage.id ? { ...m, langue } : m
        )
      );

      const intent = data.intent || "";
      const domaine = data.domaine || "";

      // Determiner si on doit afficher un formulaire interactif
      // On utilise la version normalisee pour tolerer les erreurs d'ecriture en wolof
      const lowerMsg = normaliserWolof(messageText);

      // Vérifier si le dernier message bot proposait un choix de document dans le cadre d'une INSCRIPTION
      const lastBotMsgForCtx = [...messages].reverse().find(m => m.role === "assistant");
      const lastBotWasDocChoix = lastBotMsgForCtx?.content?.includes("Quel document souhaitez-vous demander") ||
                                  lastBotMsgForCtx?.content?.includes("Lan mooy document bi bëgg nga laaj");

      const isInscriptionRequest =
        intent === "demande_inscription" ||
        lowerMsg.match(/\b(inscrire|inscription|enregistrer)\b/) ||
        lowerMsg.match(/\b(bind|dama begg bind|begg bind)\b/) ||
        // Si on répondait au menu "quel document" dans le contexte d'une inscription
        (lastBotWasDocChoix && lowerMsg.match(/\b(acte|naissance|mariage|deces|nationalite|kart|becceg|takk|dee|certificat)\b/));

      // Mots wolof explicites de demande de document → jamais traités comme suivi
      const hasWolofDocKeyword = !!lowerMsg.match(/\b(kart becceg|kàrt bëccëg|kart takk|kàrt takk|kart dee|kàrt dee|begg.*kart|dama begg.*kart|begg kayit)\b/);

      const isDocumentRequest =
        !isInscriptionRequest && !lastBotWasDocChoix && (
          (intent === "demande_document" && domaine === "etat_civil") ||
          intent === "acte_naissance" ||
          intent === "acte_naissance_wolof" ||
          hasWolofDocKeyword ||
          lowerMsg.match(/\b(kart becceg|kàrt bëccëg|kart takk|kart dee)\b/) ||
          lowerMsg.match(/\b(extrait|acte de naissance|acte naissance|certificat.*naissance|copie.*acte|mon acte|acte.*mariage|acte.*deces|certificat.*nationalite)\b/)
        );
      // Suivi : numéro DEM seul dans le message → suivi direct
      const isDEMNumero = messageText.match(/^DEM-\d{4}-\d{3}/i) || messageText.trim().match(/^DEM-\d{4}-\d{3}$/i);
      const isSuiviRequest =
        !hasWolofDocKeyword && (
          intent === "suivi_demande" ||
          intent === "suivi" ||
          !!isDEMNumero ||
          !!lowerMsg.match(/\b(topp|topp sama demande|suivre|suivi|ou en est|etat.*demande)\b/)
        );
      const isSearchByNumero = messageText.match(/N-\d{4}-\d{3}-[A-Z]{3}/i) || messageText.match(/DEM-\d{4}-\d{3}/i);
      const isServiceNumero = messageText.match(/NIN-\d{4}-\d{3}/i) || messageText.match(/CSS-\d{4}-\d{3}/i) || messageText.match(/BRS-\d{4}-\d{3}/i) || messageText.match(/CMU-\d{4}-\d{3}/i);

      // Renouvellement CNI / Passeport
      const isCNIRenouvellement = lowerMsg.match(/\b(renouveler|renouvellement|renew|expire|kart boppam|passeport|passport|cni|carte.*identite|identite.*carte)\b/);

      // Inscription aux services specifiques
      const isNINEADemande = lowerMsg.match(/\b(ninea|immatricul|registre.*commerce|rccm|dama begg ninea|entreprise)\b/);
      const isDGIDImpots = lowerMsg.match(/\b(dgid|impots?|taxe|tva|declaration|fey wall|centre fiscal|situation fiscale|patente|payer.*impot|comment.*payer|ma situation|verifier.*situation)\b/);
      const isCNSSInscription = lowerMsg.match(/\b(inscrire.*cnss|inscription.*cnss|cnss.*inscrire|bind.*cnss)\b/);
      const isBourseInscription = lowerMsg.match(/\b(bourse.*etud|inscrire.*bourse|demande.*bourse|bourse.*njang|njang.*bourse|begg.*bourse|bourse)\b/);
      const isCMUInscription = lowerMsg.match(/\b(cmu|couverture.*maladie|assurance.*maladie|maladie.*couverture|inscrire.*cmu|bind.*cmu|cmu.*famille|famille.*cmu|sante.*couverture)\b/);
      const isConsultation = lowerMsg.match(/\b(consulter|situation|mon compte|mon ninea|ma bourse|ma carte|sama ninea|sama kart)\b/);

      // DGID impots en priorite (avant isInscriptionRequest qui peut mal capturer)
      if (isDGIDImpots && !isConsultation && !isNINEADemande) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(dama|begg|sama|fey)\b/);
        if (isWolof) setCurrentLangue("wolof");

        // Répondre directement aux questions de paiement au lieu de renvoyer le menu DGID.
        const asksPayment = lowerMsg.match(/\b(payer|paiement|fey)\b/);
        if (asksPayment) {
          addAssistantMessage(
            isWolof
              ? "💳 **Naka ngay fey sa impôt yi**\n\n**Ci MAX IT :** ubbi l’application MAX IT, dem ci **Paiement**, tànn **FAY SAMA IMPÔT**, tànn sa démarche, bind xibaar yi lañu laaj, te fey. Denc reçu bi bu paiement bi jàll.\n\n**Ci SENTAX :** dem ci sentax.dgid.sn ngir teledeclarer ak telepayer. Su sa compte amul activation, laaj inscription ci eServices ji njëkk.\n\nNaka lañu lay fayee man na aju ci sa impôt ak sa statut. Bul yonnee sa mot de passe walla sa codes ci chat bi."
              : "💳 **Comment payer vos impôts et taxes**\n\n**Avec MAX IT :** ouvrez l’application MAX IT, allez dans **Paiement**, choisissez **FAY SAMA IMPÔT**, sélectionnez la démarche et renseignez les informations demandées. Effectuez le paiement, puis conservez le reçu.\n\n**Avec SENTAX :** rendez-vous sur sentax.dgid.sn pour la télédéclaration et le télépaiement. Si votre compte n’est pas encore activé, la DGID indique de demander d’abord votre inscription via eServices.\n\nLe parcours applicable dépend de votre situation fiscale. Pour les contribuables de la DGE, SENTAX est obligatoire depuis le 1er septembre 2026. Ne transmettez pas votre mot de passe ni vos codes dans ce chat.\n\nÊtes-vous un particulier ou une entreprise ? Je pourrai vous orienter vers le parcours adapté.",
            {
              langue: isWolof ? "wolof" : "francais",
            }
          );
          setIsLoading(false);
          return;
        }

        const asksCentreFiscal = lowerMsg.match(/\b(centre fiscal|fan la|ou se trouve|nekk fan|trouver.*centre)\b/);
        if (asksCentreFiscal) setShowMap(true);

        // Déclaration TVA / IS / Patente → formulaire
        const isDeclaration = lowerMsg.match(/\b(declaration|declarer|tva|patente|is\b)/);
        if (isDeclaration) {
          addAssistantMessage(
            isWolof
              ? "Waaw! Ngir def sa déclaration, remplir formulaire bii :"
              : "Pour effectuer votre déclaration fiscale, veuillez remplir ce formulaire :",
            {
              langue: isWolof ? "wolof" : "francais",
              tools_used: ["declaration_fiscale", "generer_recepisse"],
              component: "form",
              componentData: {
                titre: isWolof ? "Déclaration wàll" : "Déclaration fiscale — DGID",
                titre_wolof: "Formulaire déclaration",
                formType: "declaration_dgid",
                guide: {
                  titre: "Déclaration fiscale (TVA / IS / Patente)",
                  utilite: [
                    "Obligation legale pour tout contribuable immatricule",
                    "Eviter les penalites de retard (5% par mois)",
                    "Regulariser votre situation fiscale",
                    "Obtenir votre quitus fiscal pour les appels d'offres",
                  ],
                  utilite_wolof: [
                    "War la ngir contribuable bu bind",
                    "Ngir bañ pénalités (5% ci weer wu nekk)",
                    "Ngir yem sa situation fiscale",
                    "Ngir am quitus fiscal",
                  ],
                  delai: "Traitement immediat",
                  cout: "Variable selon le montant declare",
                  etapes: [
                    { numero: 1, titre: "Remplir le formulaire", description: "Indiquez votre NINEA, le type de declaration et le montant." },
                    { numero: 2, titre: "Calculer le montant", description: "Le systeme calcule automatiquement le montant a payer." },
                    { numero: 3, titre: "Choisir le mode de paiement", description: "Orange Money, Wave, virement bancaire ou guichet." },
                    { numero: 4, titre: "Recevoir le recepisse", description: "Un recepisse de declaration vous est delivre immediatement." },
                  ],
                  pieces_requises: [
                    { nom: "Numero NINEA", nom_wolof: "Numero NINEA", obligatoire: true },
                    { nom: "Montant du chiffre d'affaires", nom_wolof: "Montant chiffre d'affaires", obligatoire: true },
                  ],
                },
                fields: [
                  { id: "nom", label: "Nom / Raison sociale", label_wolof: "Tur / Raison sociale", type: "text", required: true, placeholder: "Ex: DIOP Moussa ou DIOP Trading SARL" },
                  { id: "prenom", label: "Prenom (si personne physique)", label_wolof: "Tur gu njekk", type: "text", required: false, placeholder: "Ex: Moussa" },
                  { id: "ninea", label: "Numero NINEA", label_wolof: "Numero NINEA", type: "text", required: true, placeholder: "Ex: NIN-2024-001" },
                  { id: "type_declaration", label: "Type de declaration", label_wolof: "Type déclaration", type: "select", required: true, options: ["TVA mensuelle", "Impot sur les societes (IS)", "Patente", "BRS (retenue a la source)"] },
                  { id: "periode", label: "Periode concernee", label_wolof: "Periode", type: "text", required: true, placeholder: "Ex: Janvier 2024, Annee 2023" },
                  { id: "montant_ca", label: "Chiffre d'affaires de la periode (FCFA)", label_wolof: "Chiffre d'affaires (FCFA)", type: "number", required: true, placeholder: "Ex: 5000000" },
                  { id: "activite", label: "Mode de paiement", label_wolof: "Naka ngay fey", type: "select", required: true, options: ["Orange Money", "Wave", "Virement bancaire", "Especes au guichet"] },
                  { id: "telephone", label: "Telephone", label_wolof: "Telefon", type: "tel", required: true, placeholder: "77 123 45 67" },
                ],
              },
            }
          );
          setIsLoading(false);
          return;
        }

        // Question centre fiscal → ouvrir la carte
        if (asksCentreFiscal) {
          addAssistantMessage(
            isWolof
              ? "📍 **Centre fiscal bi** — 🗺️ carte bi ubbee na ci kanam.\n\nTeral ci centre bu gën a jege ci sa gox ngir gis adresse bi ak waxtu yi."
              : "📍 **Votre centre fiscal** — 🗺️ La carte s'est ouverte automatiquement.\n\nCliquez sur le centre le plus proche de chez vous pour voir l'adresse et les horaires.",
            {
              langue: isWolof ? "wolof" : "francais",
              tools_used: ["get_centre_fiscal", "open_map"],
            }
          );
          setIsLoading(false);
          return;
        }

        // Message général DGID (payer, situation, etc.)
        addAssistantMessage(
          isWolof
            ? "**DGID — Sëriñ Wàll yi**\n\nLan moo la bëgg ? Teral ci bouton yi :"
            : "**DGID — Direction des Impôts et Domaines**\n\nQue souhaitez-vous faire ? Cliquez sur votre choix :",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["get_centre_fiscal", "check_declarations"],
            component: "menu_choice",
            componentData: {
              items: isWolof
                ? [
                    { icon: "💳", label: "Fey wall bi", msg: "Comment payer mes impots?" },
                    { icon: "📝", label: "Bind déclaration TVA", msg: "Je veux faire ma declaration TVA" },
                    { icon: "📍", label: "Xam centre fiscal", msg: "Ou se trouve le centre fiscal?" },
                    { icon: "📊", label: "Seetal situation fiscale", msg: "Je veux verifier ma situation fiscale" },
                  ]
                : [
                    { icon: "💳", label: "Payer mes impôts", msg: "Comment payer mes impots?" },
                    { icon: "📝", label: "Faire une déclaration TVA", msg: "Je veux faire ma declaration TVA" },
                    { icon: "📍", label: "Trouver mon centre fiscal", msg: "Ou se trouve le centre fiscal?" },
                    { icon: "📊", label: "Vérifier ma situation", msg: "Je veux verifier ma situation fiscale" },
                  ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // isInscriptionRequest = etat civil seulement, pas les autres services
      if (isInscriptionRequest && !isCNSSInscription && !isBourseInscription && !isCMUInscription && !isNINEADemande && !isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(bind|dama|begg|sama)\b/);
        if (isWolof) setCurrentLangue("wolof");

        // Si l'utilisateur a déjà choisi un document (ex: "acte de naissance" après le menu)
        const hasDocChoice = lowerMsg.match(/\b(acte.*naissance|naissance|kart becceg|extrait)\b/) ||
                             lowerMsg.match(/\b(acte.*mariage|mariage|kart takk)\b/) ||
                             lowerMsg.match(/\b(acte.*deces|deces|kart dee)\b/) ||
                             lowerMsg.match(/\b(certificat.*nationalite|nationalite)\b/) ||
                             lastBotWasDocChoix; // Réponse au menu de choix de document

        if (!hasDocChoice) {
          // D'abord demander quel document — texte + boutons cliquables
          addAssistantMessage(
            isWolof
              ? "Waaw! Lan mooy document bi bëgg nga laaj ? Teral ci bouton yi ci suuf :"
              : "Bien sûr ! Quel document souhaitez-vous demander ? Cliquez sur votre choix :",
            {
              langue: isWolof ? "wolof" : "francais",
              tools_used: ["get_documents_disponibles"],
              component: "doc_choice",
              componentData: { isWolof },
            }
          );
          setIsLoading(false);
          return;
        }

        // Déterminer quel document a été choisi
        let typeDocChoisi = "acte_naissance";
        if (lowerMsg.match(/\b(mariage|kart takk)\b/)) typeDocChoisi = "acte_mariage";
        else if (lowerMsg.match(/\b(deces|kart dee)\b/)) typeDocChoisi = "acte_deces";
        else if (lowerMsg.match(/\b(nationalite|certificat)\b/)) typeDocChoisi = "certificat_nationalite";

        // L'utilisateur a choisi un document → afficher le formulaire
        addAssistantMessage(
          isWolof
            ? "Waaw ! 📱 Jëfandikoo sa **numéro de téléphone** rekk — compte war amul. Remplir formulaire bii :"
            : "✅ Pas besoin de compte ! Juste votre **numéro de téléphone** pour recevoir votre numéro de suivi par SMS/WhatsApp.",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["inscrire_citoyen"],
            component: "form",
            componentData: {
              titre: isWolof ? "Bind ci registre bi" : "Formulaire d'inscription — État Civil",
              titre_wolof: "Inscription ci systeme bi",
              formType: "inscription",
              frais: "200 FCFA (timbre fiscal)",
              typeDocument: typeDocChoisi,
              guide: GUIDE_ETAT_CIVIL,
              fields: [
                { id: "telephone", label: "Téléphone (SMS/WhatsApp)", label_wolof: "Telefon (SMS/WhatsApp)", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "email", label: "Email (pour notification)", label_wolof: "Email (ngir notification)", type: "email", required: false, placeholder: "Ex: moussa@gmail.com" },
                { id: "commune_residence", label: "Commune de résidence", label_wolof: "Dëkk bi nga dëkk", type: "select", required: true, options: ["Dakar","Pikine","Guédiawaye","Rufisque","Thiès","Mbour","Tivaouane","Saly","Saint-Louis","Louga","Diourbel","Touba","Mbacké","Kaolack","Fatick","Tambacounda","Ziguinchor","Kolda","Matam","Kaffrine","Kédougou","Sédhiou","Podor","Dagana","Foundiougne","Nioro","Vélingara","Bignona","Autre"] },
                { id: "nom", label: "Nom de famille", label_wolof: "Tur gu moom", type: "text", required: true, placeholder: "Ex: DIOP" },
                { id: "prenom", label: "Prénom", label_wolof: "Tur gu njekk", type: "text", required: true, placeholder: "Ex: Moussa" },
                { id: "date_naissance", label: "Date de naissance", label_wolof: "Bès bu juddu", type: "date", required: true },
                { id: "lieu_naissance", label: "Lieu de naissance", label_wolof: "Fu juddu", type: "text", required: false, placeholder: "Ex: Thiès, Dakar..." },
                { id: "numero_registre", label: "N° de registre (si disponible)", label_wolof: "Numéro registre (su am)", type: "text", required: false, placeholder: "Ex: 2024/0045 — laisser vide si inconnu" },
                { id: "nom_pere", label: "Nom du père", label_wolof: "Tur baay bi", type: "text", required: false, placeholder: "Ex: DIOP Ibrahima" },
                { id: "nom_mere", label: "Nom de la mère", label_wolof: "Tur yaay bi", type: "text", required: false, placeholder: "Ex: FALL Fatou" },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // Consultation par numero de service (NIN-, CSS-, BRS-, CMU-)
      if (isServiceNumero) {
        const num = (messageText.match(/(?:NIN|CSS|BRS|CMU)-\d{4}-\d{3}/i) || [""])[0];
        await handleConsulterNumero(num);
        setIsLoading(false);
        return;
      }

      // Renouvellement Carte d'Identité Nationale
      if (isCNIRenouvellement) {
        const isWolof = langue === "wolof" && lowerMsg.match(/\b(dama|begg|sama|kart boppam)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw! Ngir renouveler sa kàrt boppam, remplir formulaire bii. War nga upload sa kàrt bu mag (expirée) :"
            : "Pour renouveler votre carte d'identite, remplissez ce formulaire. Vous devez uploader votre ancienne carte expiree :",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["renouveler_cni", "verifier_identite"],
            component: "form",
            componentData: {
              titre: isWolof ? "Renouveler Kàrt Boppam" : "Renouvellement Carte d'Identite Nationale",
              titre_wolof: "Renouvellement CNI",
              formType: "cni_renouvellement",
              frais: "2 000 FCFA (renouvellement) · Passeport : 25 000 FCFA",
              guide: {
                titre: "Carte Nationale d'Identite (CNI)",
                utilite: [
                  "Piece d'identite officielle reconnue dans toute la CEDEAO",
                  "Requise pour voyager, voter, ouvrir un compte bancaire",
                  "Obligatoire pour toutes les demarches administratives",
                ],
                utilite_wolof: [
                  "Kàrt boppam bu officiel bu xam-xam ci CEDEAO yep",
                  "Soxor ko ngir jafe-jafe, voter, ubbi compte bancaire",
                  "War la ngir yoon wi yep ci administration",
                ],
                delai: "15 a 30 jours ouvrables",
                cout: "Gratuit",
                etapes: [
                  { numero: 1, titre: "Remplir le formulaire", description: "Complétez vos informations personnelles (nom, date de naissance, adresse actuelle)." },
                  { numero: 2, titre: "Uploader l'ancienne carte", description: "Joignez une photo ou scan de votre carte d'identite expiree." },
                  { numero: 3, titre: "Uploader une photo recente", description: "Joignez une photo d'identite recente (fond blanc, moins de 3 mois)." },
                  { numero: 4, titre: "Soumettre et se presenter", description: "Apres soumission, presentez-vous au centre d'etat civil avec vos originaux pour prise d'empreintes." },
                ],
                pieces_requises: [
                  { nom: "Ancienne CNI expiree (scan/photo)", nom_wolof: "Kàrt boppam bu mag (expirée)", obligatoire: true },
                  { nom: "Photo d'identite recente (fond blanc)", nom_wolof: "Photo yakkar (fond blanc)", obligatoire: true },
                  { nom: "Acte de naissance (copie)", nom_wolof: "Kàrt bëccëg (copie)", obligatoire: true },
                  { nom: "Justificatif de domicile", nom_wolof: "Papye adresse (facture, bail...)", obligatoire: false },
                ],
              },
              fields: [
                { id: "telephone", label: "Téléphone (pour notification)", label_wolof: "Telefon (ngir SMS)", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "nom", label: "Nom de famille", label_wolof: "Tur gu moom", type: "text", required: true, placeholder: "Ex: DIOP" },
                { id: "prenom", label: "Prénom", label_wolof: "Tur gu njekk", type: "text", required: true, placeholder: "Ex: Moussa" },
                { id: "commune_residence", label: "Votre commune de résidence", label_wolof: "Sa dëkk bu dëkk", type: "select", required: true, options: [""] },
                { id: "ancienne_cni", label: "Photo de l'ancienne CNI", label_wolof: "Foto kàrt boppam bu mag", type: "file", required: true, accepte: ".pdf,.jpg,.jpeg,.png" },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // Demande NINEA (immatriculation entreprise)
      if (isNINEADemande && !isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(dama|begg|sama)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw ! 📱 Sa **numéro de téléphone** rekk — compte war amul. Remplir formulaire bii (4 champs rekk) :"
            : "✅ Pas besoin de compte ! Juste **4 informations** et votre NINEA arrive en 1-3 jours.",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["inscrire_contribuable", "generer_ninea"],
            component: "form",
            componentData: {
              titre: isWolof ? "Laaj NINEA — Bind Entreprise" : "Demande NINEA — Immatriculation Entreprise",
              titre_wolof: "Formulaire NINEA",
              formType: "ninea",
              frais: "Gratuit",
              guide: GUIDE_NINEA,
              fields: [
                { id: "telephone", label: "Votre téléphone", label_wolof: "Sa telefon", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "nom", label: "Nom du gérant", label_wolof: "Tur bu boroom bi", type: "text", required: true, placeholder: "Ex: DIOP Moussa" },
                { id: "activite", label: "Secteur d'activité", label_wolof: "Domaine liggey", type: "text", required: true, placeholder: "Ex: Commerce, BTP, Agriculture..." },
                { id: "commune_residence", label: "Commune de l'entreprise", label_wolof: "Dëkk bi entreprise bi nekk", type: "select", required: true, options: [""] },
                { id: "cni_gerant", label: "Photo de votre CNI", label_wolof: "Foto CNI bi", type: "file", required: true, accepte: ".pdf,.jpg,.jpeg,.png" },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }


      // Inscription CNSS
      if (isCNSSInscription && !isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(dama|begg|bind)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw ! 📱 Sa **numéro de téléphone** rekk — compte war amul. 3 champs rekk :"
            : "✅ Sans compte ! Juste votre **téléphone**, votre nom et votre situation. 3 champs.",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["inscrire_cnss", "generer_numero_cnss"],
            component: "form",
            componentData: {
              titre: isWolof ? "Bind ci CNSS" : "Inscription CNSS",
              titre_wolof: "Formulaire CNSS",
              formType: "cnss",
              frais: "Gratuit",
              guide: GUIDE_CNSS,
              fields: [
                { id: "telephone", label: "Votre téléphone", label_wolof: "Sa telefon", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "nom", label: "Nom complet", label_wolof: "Tur bu mat", type: "text", required: true, placeholder: "Ex: DIOP Moussa" },
                { id: "type", label: "Vous êtes", label_wolof: "Yaa ngi", type: "select", required: true, options: ["Salarié", "Employeur / Chef d'entreprise"] },
                { id: "commune_residence", label: "Votre commune de résidence", label_wolof: "Sa dëkk bu dëkk", type: "select", required: true, options: [""] },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // Inscription Bourse
      if (isBourseInscription && !isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(njang|dama|begg)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw ! 📱 Sa **téléphone** rekk — compte war amul. 3 champs :"
            : "✅ Sans compte ! Juste **3 informations** pour votre demande de bourse.",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["demande_bourse", "enregistrer_etudiant"],
            component: "form",
            componentData: {
              titre: isWolof ? "Laaj bourse njang" : "Demande de bourse d'etudes",
              titre_wolof: "Formulaire bourse",
              formType: "bourse",
              frais: "Gratuit",
              fields: [
                { id: "telephone", label: "Votre téléphone", label_wolof: "Sa telefon", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "nom", label: "Nom complet", label_wolof: "Tur bu mat", type: "text", required: true, placeholder: "Ex: DIOP Moussa" },
                { id: "commune_residence", label: "Votre commune de résidence", label_wolof: "Sa dëkk bu dëkk", type: "select", required: true, options: [""] },
                { id: "universite", label: "Université", label_wolof: "Université", type: "select", required: true, options: ["UCAD Dakar", "Université de Thiès", "UGB Saint-Louis", "Université de Ziguinchor", "Université Amadou Mahtar Mbow"] },
                { id: "filiere", label: "Filière", label_wolof: "Filière", type: "text", required: true, placeholder: "Ex: Informatique, Droit..." },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // Inscription CMU
      if (isCMUInscription && !isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(dama|begg|bind)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw ! 📱 Sa **téléphone** rekk — compte war amul. 3 champs :"
            : "✅ Sans compte ! **3 informations** pour accéder à la couverture maladie (7 000 FCFA/an).",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["inscrire_cmu", "generer_carte_cmu"],
            component: "form",
            componentData: {
              titre: isWolof ? "Bind ci CMU" : "Inscription CMU",
              titre_wolof: "Formulaire CMU",
              formType: "cmu",
              frais: "7 000 FCFA/an (individuel) · 14 000 FCFA (familial)",
              fields: [
                { id: "telephone", label: "Votre téléphone", label_wolof: "Sa telefon", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "nom", label: "Nom complet", label_wolof: "Tur bu mat", type: "text", required: true, placeholder: "Ex: DIOP Moussa" },
                { id: "commune_residence", label: "Votre commune de résidence", label_wolof: "Sa dëkk bu dëkk", type: "select", required: true, options: [""] },
                { id: "type_menage", label: "Type de couverture", label_wolof: "Type couverture", type: "select", required: true, options: ["Individuel (1 personne)", "Familial (toute la famille)"] },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      // Consultation d'un service (par nom)
      if (isConsultation) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(sama|dama|begg)\b/);
        if (isWolof) setCurrentLangue("wolof");

        // Detecter quel service l'utilisateur veut consulter
        const consulteBourse = lowerMsg.match(/\b(bourse|sama bourse|seetal.*bourse)\b/);
        const consulteCNSS = lowerMsg.match(/\b(cnss|compte.*cnss|sama.*cnss|seetal.*cnss)\b/);
        const consulteCMU = lowerMsg.match(/\b(cmu|carte.*cmu|kart.*cmu|seetal.*cmu)\b/);
        const consulteNINEA = lowerMsg.match(/\b(ninea|sama.*ninea|seetal.*ninea|mon.*ninea)\b/);
        const consulteEtatCivil = lowerMsg.match(/\b(acte|naissance|etat.civil|kart.becceg|demande|situation|suivi)\b/);

        let exempleNumero = "NIN-2024-001 (NINEA), CSS-2024-001 (CNSS), BRS-2024-001 (Bourse), CMU-2024-001 (CMU)";
        let exempleNumeroWo = "NIN-2024-001 (NINEA), CSS-2024-001 (CNSS), BRS-2024-001 (Bourse), CMU-2024-001 (CMU)";
        let serviceNameFr = "vos informations";
        let serviceNameWo = "sa informations yi";

        if (consulteBourse) {
          exempleNumero = "BRS-2024-001";
          exempleNumeroWo = "BRS-2024-001";
          serviceNameFr = "votre bourse d'etudes";
          serviceNameWo = "sa bourse njang bi";
        } else if (consulteCNSS) {
          exempleNumero = "CSS-2024-001";
          exempleNumeroWo = "CSS-2024-001";
          serviceNameFr = "votre compte CNSS";
          serviceNameWo = "sa compte CNSS bi";
        } else if (consulteCMU) {
          exempleNumero = "CMU-2024-001";
          exempleNumeroWo = "CMU-2024-001";
          serviceNameFr = "votre carte CMU";
          serviceNameWo = "sa kart CMU bi";
        } else if (consulteNINEA) {
          exempleNumero = "NIN-2024-001";
          exempleNumeroWo = "NIN-2024-001";
          serviceNameFr = "votre NINEA";
          serviceNameWo = "sa NINEA bi";
        } else if (consulteEtatCivil) {
          exempleNumero = "N-2024-001-THI (acte) ou DEM-2024-001 (suivi demande)";
          exempleNumeroWo = "N-2024-001-THI (kàrt bëccëg) walla DEM-2024-001 (suivi)";
          serviceNameFr = "votre acte d'etat civil";
          serviceNameWo = "sa kàrt bëccëg bi";
        }

        // Determiner le serviceAttendu pour validation du prefixe
        const serviceAttendu: "bourse" | "cnss" | "cmu" | "ninea" | null =
          consulteBourse ? "bourse" :
          consulteCNSS ? "cnss" :
          consulteCMU ? "cmu" :
          consulteNINEA ? "ninea" : null;
        // Note: etat civil utilise un format different (N- ou DEM-), pas de validation de prefixe strict

        addAssistantMessage(
          isWolof
            ? `Ngir gis ${serviceNameWo}, wax ma sa **numero** bi ñu la jox waxtu bu nga binda.\n\nExemple : **${exempleNumeroWo}**`
            : `Pour consulter ${serviceNameFr}, donnez-moi le **numero** qui vous a ete attribue lors de votre inscription.\n\nExemple : **${exempleNumero}**`,
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["rechercher_numero"],
            component: "search",
            componentData: { serviceAttendu },
          }
        );
        setIsLoading(false);
        return;
      }

      if (isSearchByNumero) {
        // L'utilisateur a donne un numero d'acte ou de suivi
        const numero = messageText.match(/N-\d{4}-\d{3}-[A-Z]{3}/i)?.[0] || "";
        const numeroDem = messageText.match(/DEM-\d{4}-\d{3}/i)?.[0] || "";

        if (numero) {
          // Recherche par numero d'acte
          await handleSearchCitoyen(numero);
        } else if (numeroDem) {
          // Suivi de demande
          const resSuivi = await fetch("/api/formulaire", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "suivre", numero_suivi: numeroDem }),
          });
          const suiviData = await resSuivi.json();
          const wolof = currentLangue === "wolof";
          if (suiviData.success) {
            addAssistantMessage(
              wolof ? "Suivi sa demande bi :" : "Voici le suivi de votre demande :",
              {
                tools_used: ["suivre_demande"],
                component: "suivi",
                componentData: { numeroDemande: numeroDem },
              }
            );
          } else {
            addAssistantMessage(
              wolof
                ? "Gisuma demande bi ak numero bii."
                : "Aucune demande trouvee avec ce numero de suivi."
            );
          }
        }
        setIsLoading(false);
        return;
      }

      if (isDocumentRequest) {
        // Déterminer le type de document demandé
        let typeDoc = "acte_naissance";
        let docLabelFr = "Acte de naissance";
        let docLabelWo = "Kàrt bëccëg";
        let coutFr = "200 FCFA";
        let delaiFr = "3 à 5 jours ouvrables";
        if (lowerMsg.match(/\b(mariage|takk|kart takk)\b/)) { typeDoc = "acte_mariage"; docLabelFr = "Acte de mariage"; docLabelWo = "Kàrt takk"; coutFr = "2 000 FCFA"; delaiFr = "5 à 7 jours ouvrables"; }
        else if (lowerMsg.match(/\b(deces|dee|kart dee|mort)\b/)) { typeDoc = "acte_deces"; docLabelFr = "Acte de décès"; docLabelWo = "Kàrt dee"; coutFr = "200 FCFA"; delaiFr = "3 à 5 jours ouvrables"; }
        else if (lowerMsg.match(/\b(nationalite|certificat.*nationalite)\b/)) { typeDoc = "certificat_nationalite"; docLabelFr = "Certificat de nationalité"; docLabelWo = "Certificat nationalité"; coutFr = "2 000 FCFA"; delaiFr = "7 à 15 jours ouvrables"; }

        const isWolof = langue === "wolof" && lowerMsg.match(/\b(kart becceg|kart takk|kart dee|dama begg|begg kayit)\b/);
        if (isWolof) setCurrentLangue("wolof");

        // Afficher directement le formulaire de demande de document
        addAssistantMessage(
          isWolof
            ? `📋 **${docLabelWo}** — Remplir formulaire bii ngir laaj :`
            : `📋 **${docLabelFr}** — Veuillez remplir ce formulaire pour soumettre votre demande :`,
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["detecter_intention", "get_formulaire", "preremplir_formulaire"],
            component: "form",
            componentData: {
              titre: isWolof ? `Laaj ${docLabelWo}` : `Demande : ${docLabelFr}`,
              titre_wolof: `Formulaire ${docLabelWo}`,
              formType: "demande_document",
              typeDocument: typeDoc,
              guide: {
                titre: docLabelFr,
                utilite: [
                  "Pièce officielle délivrée par l'État Civil",
                  `Coût : ${coutFr} (timbre fiscal)`,
                  `Délai : ${delaiFr}`,
                  "Lieu de retrait : centre d'état civil de votre commune",
                ],
                utilite_wolof: [
                  "Papye officiel bu État Civil",
                  `Naata : ${coutFr}`,
                  `Ñaata bes : ${delaiFr}`,
                  "Fu la jël ko : centre état civil ci sa gox",
                ],
                delai: delaiFr,
                cout: coutFr,
                etapes: [
                  { numero: 1, titre: "Remplir le formulaire", description: "Indiquez votre nom, prénom, et informations de naissance." },
                  { numero: 2, titre: "Soumettre la demande", description: "Votre demande est enregistrée et un numéro de suivi vous est attribué." },
                  { numero: 3, titre: "Retirer le document", description: `Présentez-vous au centre d'état civil de votre commune dans ${delaiFr}.` },
                ],
                pieces_requises: [
                  { nom: "Pièce d'identité (CNI ou passeport)", nom_wolof: "Kàrt boppam (CNI walla passeport)", obligatoire: true },
                  { nom: `Timbre fiscal ${coutFr}`, nom_wolof: `Timbre fiscal ${coutFr}`, obligatoire: true },
                ],
              },
              fields: [
                { id: "telephone", label: "Téléphone (SMS/WhatsApp)", label_wolof: "Telefon (SMS/WhatsApp)", type: "tel", required: true, placeholder: "77 123 45 67" },
                { id: "email", label: "Email (notification)", label_wolof: "Email (notification)", type: "email", required: false, placeholder: "Ex: moussa@gmail.com" },
                { id: "commune_naissance", label: "Commune de naissance", label_wolof: "Dëkk bu juddu", type: "select", required: true, options: ["Dakar","Pikine","Guédiawaye","Rufisque","Thiès","Mbour","Tivaouane","Saly","Saint-Louis","Louga","Diourbel","Touba","Mbacké","Kaolack","Fatick","Tambacounda","Ziguinchor","Kolda","Matam","Kaffrine","Kédougou","Sédhiou","Podor","Dagana","Foundiougne","Nioro","Vélingara","Bignona","Autre"] },
                { id: "nom", label: "Nom de famille", label_wolof: "Tur gu moom", type: "text", required: true, placeholder: "Ex: DIOP" },
                { id: "prenom", label: "Prénom", label_wolof: "Tur gu njekk", type: "text", required: true, placeholder: "Ex: Moussa" },
                { id: "date_naissance", label: "Date de naissance", label_wolof: "Bès bu juddu", type: "date", required: true },
                { id: "numero_registre", label: "N° de registre (si disponible)", label_wolof: "Numéro registre (su am)", type: "text", required: false, placeholder: "Ex: 2024/0045 — laisser vide si inconnu" },
              ],
            },
          }
        );
        setIsLoading(false);
        return;
      }

      if (isSuiviRequest) {
        const isWolof = langue === "wolof" || lowerMsg.match(/\b(topp|dama|begg|sama)\b/);
        if (isWolof) setCurrentLangue("wolof");
        addAssistantMessage(
          isWolof
            ? "Waaw! Ngir topp sa demande, wax ma sa **numero de suivi** (ex: DEM-2024-001) walla sa **tur bu mat**."
            : "Pour suivre votre demande, donnez-moi votre **numero de suivi** (ex: DEM-2024-001) ou votre **nom complet**.",
          {
            langue: isWolof ? "wolof" : "francais",
            tools_used: ["suivre_demande"],
            component: "search",
            componentData: {},
          }
        );
        setIsLoading(false);
        return;
      }

      // Verifier si le message est un nom/prenom (recherche implicite)
      const isNameSearch =
        !isDocumentRequest &&
        !isSuiviRequest &&
        messages.length > 0 &&
        messages[messages.length - 1]?.component === "search" &&
        messageText.length > 2 &&
        !messageText.includes("?");

      if (isNameSearch) {
        await handleSearchCitoyen(messageText);
        setIsLoading(false);
        return;
      }

      // Reponse normale du chatbot
      addAssistantMessage(data.response, {
        tools_used: data.tools_used,
        confiance: data.confiance,
        mode: data.nlp_mode,
        domaine: data.domaine,
      });
    } catch {
      addAssistantMessage("Desole, une erreur est survenue. Veuillez reessayer.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessageComponent = (msg: Message) => {
    if (!msg.component || !msg.componentData) return null;

    switch (msg.component) {
      case "citizen_info":
        return (
          <div className="mt-3">
            <CitizenInfo
              citoyen={msg.componentData.citoyen as {nom: string; prenom: string; date_naissance: string; lieu_naissance: string; nom_pere: string; nom_mere: string; numero_acte: string; commune: string; centre_etat_civil: string; [key: string]: string}}
              langue={currentLangue}
              delai={msg.componentData.delai as string}
              isInscription={msg.componentData.typeDocument === "inscription"}
              onConfirm={
                msg.componentData.showConfirm
                  ? () => handleConfirmDemande(msg.componentData!.citoyen as Record<string, unknown>)
                  : undefined
              }
              onModifier={
                msg.componentData.typeDocument === "inscription"
                  ? () => sendMessage("Je veux modifier mes informations")
                  : undefined
              }
            />
          </div>
        );

      case "form":
        return (
          <div className="mt-3">
            <ChatForm
              titre={msg.componentData.titre as string}
              titre_wolof={msg.componentData.titre_wolof as string}
              fields={msg.componentData.fields as Array<{id: string; label: string; label_wolof?: string; type: "text" | "date" | "select" | "tel" | "email" | "number" | "file"; required: boolean; placeholder?: string; options?: string[]; value?: string; accepte?: string}>}
              onSubmit={handleFormSubmit}
              isSubmitting={isLoading}
              langue={currentLangue}
              guide={msg.componentData.guide as DocumentGuideInfo | undefined}
              frais={msg.componentData.frais as string | undefined}
            />
          </div>
        );

      case "submission_result":
        return (
          <div className="mt-3">
            <SubmissionResult
              numero_suivi={msg.componentData.numero_suivi as string}
              delai={msg.componentData.delai as string}
              lieu_retrait={msg.componentData.lieu_retrait as string}
              langue={currentLangue}
              telephone={msg.componentData.telephone as string | undefined}
              pdfData={msg.componentData.pdfData as {type: string; service: string; nom: string; prenom: string; telephone?: string; details?: Record<string, string>} | undefined}
            />
          </div>
        );

      case "search":
        return (
          <div className="mt-3">
            <QuickSearch
              onSearch={handleSearchCitoyen}
              langue={currentLangue}
              serviceAttendu={msg.componentData.serviceAttendu as "bourse" | "cnss" | "cmu" | "ninea" | null}
            />
          </div>
        );

      case "suivi":
        return (
          <div className="mt-3">
            <SuiviDemande
              numeroDemande={msg.componentData.numeroDemande as string}
              langue={currentLangue}
            />
          </div>
        );

      case "menu_choice": {
        const items = msg.componentData.items as Array<{ icon: string; label: string; msg: string }>;
        return (
          <div className="mt-3 flex flex-col gap-2 max-w-xs">
            {items.map((item, i) => (
              <button
                key={i}
                onClick={() => sendMessage(item.msg)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-left transition-all duration-150 hover:bg-blue-50 hover:border-[#1F5C99] hover:shadow-md hover:translate-x-1"
              >
                <span className="w-6 h-6 rounded-full bg-[#1F5C99] text-white text-[10px] font-black flex items-center justify-center shrink-0">{i + 1}</span>
                <span className="text-base shrink-0">{item.icon}</span>
                <span className="text-[11px] font-semibold text-gray-800">{item.label}</span>
                <span className="ml-auto text-gray-300 text-sm">›</span>
              </button>
            ))}
          </div>
        );
      }

      case "doc_choice": {
        const wo = msg.componentData.isWolof as boolean;
        const docs = [
          { num: "1", icon: "📄", label: wo ? "Kàrt bëccëg" : "Acte de naissance",           sub: wo ? "Acte de naissance" : "État Civil",         msg: wo ? "Kàrt bëccëg" : "Acte de naissance",           color: "border-blue-200 hover:bg-blue-50 hover:border-blue-400" },
          { num: "2", icon: "💍", label: wo ? "Kàrt takk" : "Acte de mariage",               sub: wo ? "Acte de mariage" : "État Civil",            msg: wo ? "Kàrt takk" : "Acte de mariage",               color: "border-pink-200 hover:bg-pink-50 hover:border-pink-400" },
          { num: "3", icon: "🕊️", label: wo ? "Kàrt dee" : "Acte de décès",                  sub: wo ? "Acte de décès" : "État Civil",              msg: wo ? "Kàrt dee" : "Acte de décès",                  color: "border-gray-200 hover:bg-gray-50 hover:border-gray-400" },
          { num: "4", icon: "🇸🇳", label: wo ? "Certificat nationalité" : "Certificat de nationalité", sub: wo ? "" : "État Civil", msg: wo ? "Certificat nationalité" : "Certificat de nationalité", color: "border-green-200 hover:bg-green-50 hover:border-green-400" },
        ];
        return (
          <div className="mt-3 flex flex-col gap-2 max-w-xs">
            {docs.map((d, i) => (
              <button
                key={i}
                onClick={() => sendMessage(d.msg)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border bg-white text-left transition-all duration-150 hover:shadow-md hover:translate-x-1 ${d.color}`}
              >
                <span className="w-6 h-6 rounded-full bg-[#1F5C99] text-white text-[10px] font-black flex items-center justify-center shrink-0">{d.num}</span>
                <span className="text-base shrink-0">{d.icon}</span>
                <span className="text-[11px] font-semibold text-gray-800">{d.label}</span>
                <span className="ml-auto text-gray-300 text-sm">›</span>
              </button>
            ))}
          </div>
        );
      }

      default:
        return null;
    }
  };

  // Langue d'affichage de l'interface :
  // - "wolof" ou "francais" force : on utilise cette langue
  // - "auto" : on utilise currentLangue (detectee automatiquement par le NLP)
  const uiLang = selectedLang === "wolof" ? "wo" : selectedLang === "francais" ? "fr" : (currentLangue === "wolof" ? "wo" : "fr");
  const t = UI_TEXT[uiLang];

  return (
    <div className={`flex flex-col h-screen transition-colors duration-300 ${darkMode ? "bg-[#1a1a2e] text-gray-100" : "bg-[#f0f7f4]"}`} role="application" aria-label="SunuBot — Assistant administratif du Sénégal">
      {/* Skip to content */}
      <a href="#chat-input" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-2 focus:left-2 focus:bg-white focus:text-[#1F5C99] focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:text-sm focus:font-semibold">
        Aller au chat
      </a>
      {/* Header */}
      <header role="banner" aria-label="Navigation SunuBot" className={`${darkMode ? "bg-gradient-to-r from-[#0d1b2a] via-[#1b2838] to-[#0d1b2a] border-b border-white/10" : "bg-gradient-to-r from-[#0a2a4a] via-[#1F5C99] to-[#0f3d6e]"} text-white px-5 py-3 shadow-2xl flex items-center gap-3 backdrop-blur-xl relative overflow-hidden`}>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50 pointer-events-none" />
        {/* Logo officiel République du Sénégal */}
        <div className="relative flex items-center gap-2.5 bg-white/8 border border-white/15 rounded-xl px-2.5 py-1.5 backdrop-blur-sm">
          <svg width="36" height="24" viewBox="0 0 30 20" className="rounded shadow-sm shrink-0" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="0" width="10" height="20" fill="#009A44" />
            <rect x="10" y="0" width="10" height="20" fill="#FCD116" />
            <rect x="20" y="0" width="10" height="20" fill="#DC241F" />
            <polygon points="15,6.5 16.2,10.2 20,10.2 17,12.5 18.1,16.2 15,14 11.9,16.2 13,12.5 10,10.2 13.8,10.2" fill="#009A44" />
          </svg>
          <div className="hidden sm:block">
            <p className="text-white font-black text-[10px] leading-tight" style={{ fontFamily: "Georgia, serif" }}>République du Sénégal</p>
            <p className="text-white/50 text-[7px] italic leading-tight" style={{ fontFamily: "Georgia, serif" }}>un Peuple, un But, une Foi</p>
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border border-[#1F5C99] animate-pulse" />
        </div>
        <div className="relative flex-1 min-w-0">
          <h1 className="font-black text-lg tracking-tight flex items-center gap-2">
            <span className="bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">SunuBot</span>
            <span className="text-[8px] bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold hidden md:inline">v2.0</span>
          </h1>
          <span className="text-[10px] text-white/60 truncate block">{t.subtitle}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* Badge MCP */}
          <span className="px-2.5 py-1 rounded-full text-[9px] font-bold bg-white/10 border border-white/20 hidden lg:block tracking-wider uppercase">
            MCP · NLP · mBERT
          </span>
          {/* Navigation desktop */}
          <a href="/suivi" className="hidden sm:flex items-center gap-1 bg-green-500/20 hover:bg-green-500/30 border border-green-400/30 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200 text-green-300" title="Suivi de demande">
            <span className="text-sm">🔍</span>
            <span className="hidden md:inline">Suivi</span>
          </a>
          <a href="/mobile" className="hidden sm:flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/10 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200" title="Mobile">
            <span className="text-sm">📱</span>
            <span className="hidden md:inline">Mobile</span>
          </a>
          <a href="/whatsapp" className="hidden sm:flex items-center gap-1 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/30 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200 text-[#25D366]" title="WhatsApp">
            <span className="text-sm">💬</span>
            <span className="hidden md:inline">WhatsApp</span>
          </a>
          <a href="/aide" className="hidden sm:flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/10 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200" title="Aide">
            <HelpCircle className="w-3 h-3" />
            <span className="hidden md:inline">Aide</span>
          </a>
          <a href="/admin" className="hidden sm:flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/10 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200" title="Administration">
            <Shield className="w-3 h-3" />
            <span className="hidden md:inline">Admin</span>
          </a>
          {/* Menu mobile hamburger */}
          <div className="relative sm:hidden">
            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="flex items-center justify-center w-8 h-8 bg-white/10 hover:bg-white/20 rounded-lg border border-white/10 transition"
            >
              <span className="text-sm">☰</span>
            </button>
            {showMobileMenu && (
              <div className="absolute right-0 top-10 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 w-48 z-50">
                {[
                  { href: "/landing", icon: "🏠", label: "Présentation" },
                  { href: "/suivi", icon: "🔍", label: "Suivi demande" },
                  { href: "/mobile", icon: "📱", label: "Version Mobile" },
                  { href: "/whatsapp", icon: "💬", label: "WhatsApp" },
                  { href: "/aide", icon: "❓", label: "Aide & FAQ" },
                  { href: "/admin", icon: "🔒", label: "Administration" },
                ].map((item) => (
                  <a key={item.href} href={item.href}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 transition"
                    onClick={() => setShowMobileMenu(false)}
                  >
                    <span>{item.icon}</span> {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>
          {/* Dark mode */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex items-center justify-center w-8 h-8 bg-white/10 hover:bg-white/20 rounded-lg border border-white/10 transition-all duration-200"
            title={darkMode ? "Mode clair" : "Mode sombre"}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 text-yellow-300" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          {/* Langue */}
          <button
            onClick={() => setSelectedLang(selectedLang === "auto" ? "wolof" : selectedLang === "wolof" ? "francais" : "auto")}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-lg text-[11px] transition-all duration-200 border border-white/10 font-medium"
          >
            <Globe className="w-3.5 h-3.5" />
            {selectedLang === "auto" ? "Auto" : selectedLang === "wolof" ? "WO" : "FR"}
          </button>
        </div>
      </header>

      {/* Modal Carte */}
      {showMap && (
        <GeoMap langue={currentLangue} onClose={() => setShowMap(false)} />
      )}

      {/* Body : Sidebar + Chat */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          darkMode={darkMode}
          uiLang={uiLang}
          setShowMap={setShowMap}
          sendMessage={sendMessage}
          messages={messages}
          services={SERVICES}
        />

        {/* Zone chat principale */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Sous-header chat */}
          <div className={`px-4 py-2 ${darkMode ? "bg-[#1e1e36] border-b border-white/10" : "bg-white/95 backdrop-blur-sm border-b border-gray-100/80"} shadow-sm flex items-center gap-3`}>
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center shadow-md">
                <span className="text-[9px] font-black text-white">SB</span>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className={`text-xs font-black ${darkMode ? "text-white" : "text-gray-800"}`}>SunuBot</p>
                  <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${darkMode ? "bg-white/10 text-white/60" : "bg-gray-100 text-gray-500"}`}>
                    {uiLang === "wo" ? "Ndimbalkat" : "Assistant"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] text-green-600 font-medium">{t.online}</span>
                  {nlpMode && (
                    <span className="px-1.5 py-0.5 text-[9px] font-mono rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                      {nlpMode === "mbert+mistral" ? "mBERT+Mistral" : nlpMode === "mistral" ? "Mistral" : nlpMode === "mbert" ? "mBERT" : nlpMode}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 mr-2">
                <a href="/status" className="text-[10px] text-gray-400 hover:text-[#1F5C99] transition flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Status
                </a>
                <span className="text-gray-200">|</span>
                <a href="/api-docs" className="text-[10px] text-gray-400 hover:text-[#1F5C99] transition">API</a>
              </div>
              <div className="flex gap-1">
                {(["fr", "wo"] as const).map(l => (
                  <button
                    key={l}
                    onClick={() => setSelectedLang(l === "fr" ? "francais" : "wolof")}
                    className={`px-3 py-1 text-[11px] rounded-full border transition font-semibold ${
                      (uiLang === l) ? "bg-[#1F5C99] border-[#1F5C99] text-white shadow-sm" : "border-gray-300 text-gray-500 hover:border-[#1F5C99]"
                    }`}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
                <button
                  onClick={() => setSelectedLang("auto")}
                  className={`px-3 py-1 text-[11px] rounded-full border transition font-semibold ${
                    selectedLang === "auto" ? "bg-[#1F5C99] border-[#1F5C99] text-white shadow-sm" : "border-gray-300 text-gray-500 hover:border-[#1F5C99]"
                  }`}
                >
                  AUTO
                </button>
              </div>
            </div>
          </div>

          {/* Messages area */}
          <div role="log" aria-live="polite" aria-label="Messages du chat"
            className={`flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-4 ${darkMode ? "bg-gradient-to-b from-[#1a1a2e] via-[#16213e] to-[#1a1a2e]" : "bg-gradient-to-b from-slate-50 via-blue-50/20 to-slate-50"}`}
            ref={(el) => { if (el && messages.length === 0) el.scrollTop = 0; }}
          >
            {/* Welcome Hero Screen */}
            {showServices && messages.length === 0 && (
              <WelcomeHero uiLang={uiLang} t={t} sendMessage={sendMessage} />
            )}

            {/* Messages */}
            {messages.map((msg) => (
              <div key={msg.id}>
                <ChatMessage
                  role={msg.role}
                  content={msg.content}
                  langue={msg.langue}
                  tools_used={msg.tools_used}
                  timestamp={msg.timestamp}
                  darkMode={darkMode}
                  confiance={msg.confiance}
                  mode={msg.mode}
                  domaine={msg.domaine}
                />
                {/* Boutons TTS + traduction sous chaque message assistant */}
                {msg.role === "assistant" && msg.content.length > 5 && (
                  <div className="flex items-center gap-2 ml-10 mt-1">
                    <TTSButton text={msg.content} langue={msg.langue} />
                    <TranslationHint text={msg.content} sourceLangue={msg.langue || "francais"} />
                  </div>
                )}
                {msg.role === "assistant" && renderMessageComponent(msg)}
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex gap-3">
                <div className="shrink-0 w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] flex items-center justify-center text-[10px] font-black text-white shadow-lg ring-2 ring-white mt-1">SB</div>
                <div className={`${darkMode ? "bg-[#252547] border border-white/10" : "bg-white border border-blue-100"} rounded-2xl rounded-tl-sm px-4 py-3 shadow-md max-w-xs`}>
                  <div className="space-y-1.5">
                    {[
                      { label: uiLang === "wo" ? "mBERT détecte l'intention..." : "mBERT détecte l'intention...", done: loadingStep >= 1 },
                      { label: uiLang === "wo" ? "Routage MCP en cours..." : "Routage vers le serveur MCP...", done: loadingStep >= 2 },
                      { label: uiLang === "wo" ? "Mistral génère la réponse..." : "Mistral génère la réponse...", done: loadingStep >= 3 },
                    ].map((step, i) => (
                      <div key={i} className={`flex items-center gap-2 transition-all duration-300 ${i <= loadingStep ? "opacity-100" : "opacity-30"}`}>
                        {step.done ? (
                          <span className="text-green-500 text-xs">✓</span>
                        ) : i === loadingStep ? (
                          <div className="flex gap-0.5">
                            <div className="w-1.5 h-1.5 bg-[#1F5C99] rounded-full animate-bounce [animation-delay:0ms]" />
                            <div className="w-1.5 h-1.5 bg-[#1F5C99] rounded-full animate-bounce [animation-delay:150ms]" />
                            <div className="w-1.5 h-1.5 bg-[#1F5C99] rounded-full animate-bounce [animation-delay:300ms]" />
                          </div>
                        ) : (
                          <div className="w-3.5 h-0.5 bg-gray-200 rounded" />
                        )}
                        <span className={`text-[11px] ${step.done ? "text-green-600 font-medium" : i === loadingStep ? "text-[#1F5C99] font-semibold" : "text-gray-400"}`}>
                          {step.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className={`relative px-4 py-3 ${darkMode ? "bg-[#1e1e36]/95 backdrop-blur-xl border-t border-white/10" : "bg-white/95 backdrop-blur-xl border-t border-gray-100"} shadow-[0_-4px_20px_rgba(0,0,0,0.05)] flex gap-2 items-center`}>
            <VoiceInput
              onTranscript={(text) => { setInput(text); setTimeout(() => sendMessage(text), 100); }}
              langue={currentLangue}
              disabled={isLoading}
            />
            <div className="relative flex-1">
              <input
                id="chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendMessage(); } }}
                placeholder={messages.length === 0
                  ? (uiLang === "wo" ? PLACEHOLDERS_WO[placeholderIdx] : PLACEHOLDERS_FR[placeholderIdx])
                  : t.placeholder}
                aria-label="Tapez votre message"
                maxLength={2000}
                className={`w-full px-4 py-3 text-sm placeholder:text-gray-400 rounded-2xl outline-none transition-all duration-200 ${darkMode ? "text-gray-100 border border-white/15 bg-white/5 focus:border-blue-400 focus:bg-white/10 focus:ring-2 focus:ring-blue-400/20" : "text-gray-900 border border-gray-200 bg-gray-50/80 focus:border-[#1F5C99] focus:bg-white focus:ring-2 focus:ring-[#1F5C99]/15 focus:shadow-lg"}`}
                disabled={isLoading}
              />
              {input.length > 0 && (
                <span className={`absolute top-1 right-3 text-[9px] ${input.length > 1800 ? "text-red-500 font-semibold" : input.length > 1000 ? "text-amber-500" : "text-gray-300"}`}>
                  {input.length}/2000
                </span>
              )}
            </div>
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              aria-label="Envoyer le message"
              className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1F5C99] to-[#0f3d6e] text-white flex items-center justify-center hover:from-[#174a7a] hover:to-[#0d3460] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 shrink-0 shadow-lg hover:shadow-xl active:scale-90"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          {/* Stats bar */}
          <div className={`px-4 py-1.5 ${darkMode ? "bg-[#1a1a2e] border-t border-white/5" : "bg-gradient-to-r from-slate-50 to-blue-50/50 border-t border-gray-100"} flex gap-4 items-center`}>
            <div className="flex gap-3 items-center">
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-md bg-blue-50 flex items-center justify-center text-[8px]">💬</span>
                <strong className="text-gray-600">{messages.length}</strong> messages
              </span>
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-md bg-amber-50 flex items-center justify-center text-[8px]">⚡</span>
                <strong className="text-gray-600">{messages.filter(m => m.tools_used && m.tools_used.length > 0).length}</strong> MCP
              </span>
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-md bg-green-50 flex items-center justify-center text-[8px]">📋</span>
                <strong className="text-gray-600">{messages.filter(m => m.component === "submission_result").length}</strong> {uiLang === "wo" ? "demandes" : "demandes"}
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${currentLangue === "wolof" ? "bg-green-50 text-green-700 border border-green-200" : "bg-blue-50 text-blue-700 border border-blue-200"}`}>
                {currentLangue === "wolof" ? "🗣️ Wolof" : "🇫🇷 FR"}
              </span>
            </div>
            {messages.length >= 3 && !showSatisfaction && (
              <button
                onClick={() => setShowSatisfaction(true)}
                className="ml-auto text-[10px] bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full hover:shadow-md transition-all duration-200 font-semibold flex items-center gap-1"
              >
                ⭐ {uiLang === "wo" ? "Juge SunuBot" : "Évaluer"}
              </button>
            )}
          </div>

          {/* Formulaire satisfaction */}
          {showSatisfaction && (
            <div className="absolute bottom-20 right-4 z-50 shadow-2xl">
              <SatisfactionForm
                langue={currentLangue}
                service={messages.find(m => m.component === "submission_result")
                  ? (messages.find(m => m.component === "submission_result")?.componentData?.pdfData as {service?: string})?.service
                  : undefined}
                onClose={() => setShowSatisfaction(false)}
              />
            </div>
          )}
        </div>
      </div>
      <Onboarding />
    </div>
  );
}
