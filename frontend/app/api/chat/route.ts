import { NextRequest, NextResponse } from "next/server";
import { analyserMessage, checkNLPHealth } from "@/lib/nlp-client";
import { processMessage } from "@/lib/mcp-orchestrator";
import prisma from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";
import { createTrace, addToSession } from "@/lib/mcp-tracer";

// Réponses enrichies basées sur l'analyse NLP + routage MCP
const RESPONSES_PAR_INTENTION: Record<string, Record<string, { fr: string; wo: string }>> = {
  demande_document: {
    etat_civil: {
      fr: "📋 **Acte de naissance**\n\n✅ **200 FCFA** · **3-5 jours** · Mairie de votre commune\n\nÀ apporter : CNI + ancien acte (si disponible)\n\n💡 Pas dans votre ville d'origine ? Je peux vous aider à faire la demande à distance.\n\nJe vous aide à remplir le formulaire ?",
      wo: "📋 **Kàrt bëccëg**\n\n✅ **200 FCFA** · **3-5 bés** · Mairie ci sa gox\n\n**Papye yi nga war indil :**\n- CNI walla passeport\n- Kàrt bu yàgg (su am ko)\n- Timbre fiscal 200 FCFA\n\n💡 Dëkk bu yàq nga ci sa dëkk bu juddu ? Man naa la ndimbal yonnee distance.\n\nBëgg nga remplir formulaire bi ?",
    },
    dgid: {
      fr: "🏛️ **NINEA / Document fiscal**\n\n✅ **Gratuit** · **1-3 jours** · Centre Fiscal Thiès\n\nÀ apporter : CNI + plan de localisation (+ RCCM si entreprise)\n\nJe vous aide à remplir le formulaire ?",
      wo: "🏛️ **NINEA / Papye fiscal**\n\n✅ **Dara** · **1-3 bés** · Centre Fiscal Thiès\n\nIndil : CNI + plan localisation (+ RCCM su am entreprise)\n\nBëgg nga remplir formulaire bi ?",
    },
    cnss: {
      fr: "❤️ **CNSS**\n\n✅ **Gratuit** · **15 jours** · Agence CNSS Thiès (Rond-point Colobane)\n\nÀ apporter : CNI + contrat de travail + bulletins de salaire\n\nJe vous aide à vous inscrire ?",
      wo: "❤️ **CNSS — Securite Sociale**\n\n✅ **Dara** · **15 bés** · Agence CNSS Thiès\n\n**Papye yi :**\n- CNI\n- Contrat liggéey\n- Bulletins de salaire (3 yu mujj)\n\n📍 **Thiès :** Rond-point Colobane\n📞 33 889 82 00\n\nNdax boroom liggéey nga walla liggéeykaat ?\n\nBëgg nga bind leegi ?",
    },
  },
  question_procedure: {
    etat_civil: {
      fr: "📋 **Obtenir un acte d'état civil**\n\n1️⃣ Remplissez le formulaire (ici ou à la mairie)\n2️⃣ Apportez votre CNI + 200 FCFA\n3️⃣ Revenez dans 3-5 jours\n\nVous n'êtes pas dans votre ville natale ? Dites-le moi, j'ai une solution.",
      wo: "📋 **Jënd kàrt d'état civil**\n\n1️⃣ Remplir formulaire bi (fii walla ci mairie bi)\n2️⃣ Indil CNI + 200 FCFA\n3️⃣ Dellu ci 3-5 bés\n\nDëkk bu yàq nga ? Wax ma, am na jëf.",
    },
    dgid: {
      fr: "🏛️ **Payer ses impôts (DGID)**\n\n📱 **Le plus simple :** Orange Money / Wave → code *144#\n🌐 **En ligne :** etax.dgid.sn\n🏦 **Au guichet :** Centre Fiscal Thiès, Carrefour Dial Diop\n\n📅 Dates limites : TVA le 20, IS le 30 avril, Patente le 31 jan\n\nVoulez-vous localiser votre centre fiscal ?",
      wo: "🏛️ **Fey wàll (DGID)**\n\n📱 **Bu gën a yombal :** Orange Money / Wave → code *144#\n🌐 **Internet :** etax.dgid.sn\n🏦 **Ci guichet :** Centre Fiscal Thiès\n\n📅 Dates : TVA 20 weer, IS 30 avril, Patente 31 jan\n\nBëgg nga xam fan la centre fiscal bi nekk ?",
    },
    cnss: {
      fr: "❤️ **S'inscrire à la CNSS**\n\n1️⃣ Remplissez le formulaire (5 minutes)\n2️⃣ Apportez : CNI + contrat de travail\n3️⃣ Votre numéro CNSS arrive sous 15 jours\n\nC'est votre employeur ou vous-même qui vous inscrivez ?",
      wo: "❤️ **Bind ci CNSS**\n\n1️⃣ Remplir formulaire bi (5 minit)\n2️⃣ Indil : CNI + contrat\n3️⃣ Numéro CNSS bi ëmb ci 15 bés\n\nSa boroom liggéey moo lay bind walla yow ?",
    },
  },
  question_lieu: {
    etat_civil: {
      fr: "📍 **État civil** → Mairie de votre commune\n\n🕐 Lundi-Vendredi, 8h-16h\n\n📌 **Thiès :** Mairie Thiès, Avenue Lamine Guèye\n📌 **Dakar :** Mairie de votre arrondissement\n\nVous cherchez une autre ville ?",
      wo: "📍 **État civil** → Meeri ci sa gox\n\n🕐 Altine-Àjjuma, 8h-16h\n\n📌 **Thiès :** Mairie Thiès, Avenue Lamine Guèye\n\nFan nga nekk ?",
    },
    dgid: {
      fr: "📍 **DGID** → Centre fiscal de votre région\n\n📌 **Thiès :** Carrefour Dial Diop\n📌 **Dakar :** Plateau, Avenue Peytavin\n🌐 En ligne : etax.dgid.sn\n\nVous êtes dans quelle ville ?",
      wo: "📍 **DGID** → Centre fiscal ci sa dëkk\n\n📌 **Thiès :** Carrefour Dial Diop\n🌐 Internet : etax.dgid.sn\n\nFan nga nekk ?",
    },
    cnss: {
      fr: "📍 **CNSS** → Agence de votre région\n\n📌 **Thiès :** Rond-point Colobane\n📌 **Dakar :** Immeuble Seydi Djamil\n📞 33 889 82 00\n🕐 Lundi-Vendredi, 8h-16h",
      wo: "📍 **CNSS** → Agence ci sa dëkk\n\n📌 **Thiès :** Rond-point Colobane\n📞 33 889 82 00\n🕐 Altine-Àjjuma, 8h-16h",
    },
  },
  question_cout: {
    etat_civil: {
      fr: "💵 **Tarifs état civil**\n\n- Acte de naissance : **200 FCFA**\n- Acte de mariage : **2 000 FCFA**\n- Acte de décès : **200 FCFA**\n- Certificat de nationalité : **2 000 FCFA**\n\nLequel vous intéresse ?",
      wo: "💵 **Ñaata lay jar**\n\n- Kàrt bëccëg : **200 FCFA**\n- Kàrt takk : **2 000 FCFA**\n- Kàrt dee : **200 FCFA**\n\nLan la bëgg ?",
    },
    dgid: {
      fr: "💵 **Tarifs DGID**\n\n- NINEA : **Gratuit**\n- Attestation fiscale : **1 000 FCFA**\n- Quitus fiscal : **2 000 FCFA**\n- Passeport (timbre) : **25 000 FCFA**\n\nVoulez-vous des détails sur une démarche ?",
      wo: "💵 **Ñaata lay jar (DGID)**\n\n- NINEA : **Dara**\n- Attestation : **1 000 FCFA**\n- Quitus fiscal : **2 000 FCFA**\n- Passeport (timbre) : **25 000 FCFA**\n\nLan moo la bëgg ?",
    },
  },
  salutation: {
    general: {
      fr: "Bonjour ! 👋 Je suis **SunuBot**, votre assistant administratif.\n\nJe parle **Français et Wolof**. Je peux vous aider pour :\n📋 État Civil · 🏛️ DGID/NINEA · ❤️ CNSS · 🏥 CMU · 🎓 Bourse\n\nQue voulez-vous faire ?",
      wo: "Jàmm ! 👋 Maa ngi **SunuBot**, sa ndimbalkat ci yoon wi.\n\nDegg naa **Wolof ak Français**. Man naa la ndimbal ci :\n📋 État Civil · 🏛️ DGID · ❤️ CNSS · 🏥 CMU · 🎓 Bourse\n\nLan la bëgg ?",
    },
  },
  question_delai: {
    etat_civil: {
      fr: "⏱️ **Délais état civil**\n\n| Document | Délai |\n|----------|-------|\n| Acte de naissance | 3-5 jours ouvrables |\n| Acte de mariage | 5-7 jours ouvrables |\n| Acte de décès | 2-3 jours ouvrables |\n| Certificat de nationalité | 7-10 jours ouvrables |\n| Certificat de résidence | 2-3 jours ouvrables |\n\n📍 **À Thiès :** Mairie de Thiès, Avenue Lamine Guèye\n🕐 **Horaires :** Lundi-Vendredi 8h-16h (fermé jours fériés)\n\n💡 Avec SunuBot, soumettez en ligne et venez uniquement retirer !",
      wo: "⏱️ **Ñaata bés (état civil)**\n\n- Kàrt bëccëg : 3-5 bés\n- Kàrt takk : 5-7 bés\n- Kàrt dee : 2-3 bés\n- Certificat nationalité : 7-10 bés\n- Certificat résidence : 2-3 bés\n\n📍 **Ci Thiès :** Mairie Thiès, Avenue Lamine Guèye\n🕐 **Waxtu :** Altine-Àjjuma 8h-16h\n\n💡 Ak SunuBot, yonnee ci internet te dem rekk ngir jël !",
    },
    dgid: {
      fr: "⏱️ **Délais fiscaux (DGID)**\n\n| Démarche | Délai |\n|----------|-------|\n| NINEA | 1-3 jours ouvrables |\n| Attestation de régularité | 5-10 jours ouvrables |\n| Quitus fiscal | 3-5 jours ouvrables |\n| Inscription patente | 5-7 jours ouvrables |\n\n📍 **À Thiès :** Centre Fiscal Thiès, Carrefour Dial Diop\n🌐 **En ligne :** etax.dgid.sn · sentax.dgid.sn",
      wo: "⏱️ **Ñaata bés (DGID)**\n\n- NINEA : 1-3 bés\n- Attestation régularité : 5-10 bés\n- Quitus fiscal : 3-5 bés\n- Patente : 5-7 bés\n\n📍 **Ci Thiès :** Centre Fiscal Thiès, Carrefour Dial Diop\n🌐 **Internet :** etax.dgid.sn",
    },
    cnss: {
      fr: "⏱️ **Délais CNSS**\n\n| Démarche | Délai |\n|----------|-------|\n| Inscription salarié | 15 jours ouvrables |\n| Attestation cotisation | 5-7 jours |\n| Carnet de retraite | 30 jours |\n| Allocations familiales | 20-30 jours |\n\n📍 **Agence CNSS Thiès :** Rond-point Colobane\n📞 **Tél :** 33 889 82 00",
      wo: "⏱️ **Ñaata bés (CNSS)**\n\n- Bind liggéeykaat : 15 bés\n- Attestation cotisation : 5-7 bés\n- Carnet retraite : 30 bés\n- Allocations familiales : 20-30 bés\n\n📍 **Agence CNSS Thiès :** Rond-point Colobane\n📞 **Tél :** 33 889 82 00",
    },
  },
  renouvellement_cni: {
    general: {
      fr: "🪪 **Renouvellement CNI / Passeport**\n\n**Pour la CNI (Carte Nationale d'Identité) :**\n1. Se présenter à la Brigade de Gendarmerie ou Commissariat\n2. Pièces : ancienne CNI + acte de naissance + 2 photos\n3. Coût : Gratuit (1ère délivrance) · 2 000 FCFA (renouvellement)\n4. Délai : 15-30 jours\n\n**Pour le Passeport :**\n1. Direction de la Police Nationale (DPN) ou Commissariat\n2. Pièces : CNI valide + acte de naissance + 2 photos + timbre fiscal\n3. Coût : **25 000 FCFA** (timbre fiscal — ordinaire) · 50 000 FCFA (urgent)\n4. Délai : 15 jours (ordinaire) · 72h (urgent)\n\n📍 **À Thiès :** Commissariat Central, Avenue Lamine Guèye\n\n---\n⚠️ **Vous êtes loin de votre commune d'origine ?** Répondez 'état civil distance' pour savoir comment faire depuis une autre ville.",
      wo: "🪪 **Renouveler CNI / Passeport**\n\n**Ngir CNI :**\n1. Dem ci Gendarmerie walla Commissariat\n2. Papye : CNI bu yàgg + kàrt bëccëg + 2 fotos\n3. Ñaata : Dara (njëkk) · 2 000 FCFA (renouveler)\n4. Ñaata bés : 15-30 bés\n\n**Ngir Passeport :**\n1. Direction Police Nationale walla Commissariat\n2. Papye : CNI + kàrt bëccëg + 2 fotos + timbre fiscal\n3. Ñaata : **25 000 FCFA** (timbre fiscal — ordinaire) · 50 000 FCFA (jaafal)\n4. Ñaata bés : 15 bés (ordinaire) · 72h (jaafal)\n\n📍 **Ci Thiès :** Commissariat Central, Avenue Lamine Guèye\n\n---\n⚠️ **Dëkk boo nekk bu gëna jege sa gox ?** Tontu 'état civil jege' ngir xam naka la def.",
    },
  },
  etat_civil_distance: {
    general: {
      fr: "📍 **Demande d'état civil depuis une autre région**\n\nSituation fréquente au Sénégal : vous êtes à Dakar mais votre acte de naissance est à Ziguinchor, Thiès, Kaolack...\n\n**Solutions disponibles :**\n\n**Option 1 — Procuration (recommandé)**\nEnvoyez une **procuration signée** à un proche dans votre commune d'origine. Cette personne peut récupérer l'acte à votre place.\n\n**Option 2 — Demande postale**\nEnvoyez une lettre à la mairie de votre commune avec :\n- Photocopie CNI\n- Fiche familiale ou livret de famille\n- Enveloppe affranchie pour le retour\n\n**Option 3 — Demande en ligne (SunuBot)**\nSoumettez votre demande ici. Le dossier sera envoyé à la mairie compétente. Vous serez notifié par email/WhatsApp quand l'acte est prêt, et vous pouvez le récupérer lors de votre prochain passage.\n\n**Option 4 — Tribunal régional**\nEn cas d'urgence (visa, passeport), le tribunal de votre ville peut parfois établir un **jugement supplétif** en attendant.\n\n💡 Avec SunuBot, vous pouvez initier la démarche depuis n'importe quelle ville du Sénégal !",
      wo: "📍 **Laaj kàrt ci dëkk bu yàq**\n\nNdax nekk na ci Dakar waaye sa kàrt bëccëg bi nekk na ci Ziguinchor, Thiès, Kawlak...?\n\n**Jëfandikoo yi am :**\n\n**Option 1 — Procuration (bu gën a baax)**\nYonnee **procuration bi** ci sa mbokk ci sa gox. Mën na ko jël ngir yaw.\n\n**Option 2 — Dem ci poste**\nYonnee wakhtaan ci mairie ci sa gox ak :\n- Fotokopie CNI\n- Fiche familiale walla livret famille\n- Enveloppe bu timbre am\n\n**Option 3 — Demande internet (SunuBot)**\nYonnee sa demande fii. Dossier bi dinaa ko yonnee ci mairie bi. Dinaa la yëgle ci email/WhatsApp bu kàrt bi jëkkël na.\n\n**Option 4 — Tribunal régional**\nSu dafa urgence (visa, passeport), tribunal bi ci sa dëkk mën na def **jugement supplétif**.\n\n💡 Ak SunuBot, man nga tambali sa demande ci dëkk bu nekk ci Sénégal !",
    },
  },
  demande_cmu: {
    general: {
      fr: "🏥 **Couverture Maladie Universelle (CMU)**\n\nLa CMU vous donne accès aux soins de santé à prix réduit.\n\n**Pour s'inscrire :**\n1. Remplir le formulaire d'adhésion\n2. Pièces : CNI + acte de naissance\n3. Photo d'identité\n4. Cotisation annuelle : 7 000 FCFA/personne\n\n**Avantages :**\n- 80% des frais médicaux pris en charge\n- Accès hôpitaux publics et postes de santé\n- Médicaments à prix réduit\n\n**Lieu à Thiès :** Inspection Régionale CMU, Thiès\n\nVoulez-vous vous inscrire maintenant ?",
      wo: "🏥 **CMU (Couverture Maladie Universelle)**\n\nCMU mooy jaay nguur bu la yëgël ci tëb ak jom bu kanam ci défaar\n\n**Ngir bind :**\n1. Remplir formulaire bi\n2. Papye : CNI + kàrt bëccëg\n3. Foto\n4. Cotisation : 7 000 FCFA/nit\n\n**Avantages yi :**\n- 80% dépenses santé yi yëgël na\n- Hôpitaux ak postes santé yi\n- Médicaments ci njëg bu kanam\n\nBëgg nga bind leegi?",
    },
  },
  demande_bourse: {
    general: {
      fr: "🎓 **Bourse d'études nationale**\n\nLa bourse universitaire est accordée aux étudiants méritants.\n\n**Conditions :**\n- Être inscrit dans un établissement public reconnu\n- Nationalité sénégalaise\n- Ressources familiales insuffisantes\n\n**Dossier à fournir :**\n1. Acte de naissance\n2. Attestation d'inscription\n3. Relevé de notes (dernière année)\n4. CNI des parents\n5. Fiche familiale de salaire\n\n**Montant :** 50 000 à 70 000 FCFA/mois selon le niveau\n**Dépôt :** CROUS Dakar ou représentation régionale\n\nVoulez-vous remplir le formulaire ?",
      wo: "🎓 **Bourse njang**\n\nBourse universitaire bi dox na ci jangalekat yi bu baax.\n\n**Sutur yi :**\n- Bind ci école publique bi ñu xeewul\n- Dinganke Sénégalais\n- Sa mbokk yëgël dul xam\n\n**Papye yi :**\n1. Kàrt bëccëg\n2. Attestation inscription\n3. Relevé de notes\n4. CNI baay ak yaay\n5. Fiche familiale salaire\n\n**Ñaata :** 50 000 ba 70 000 FCFA/weer\n\nBëgg nga remplir formulaire bi?",
    },
  },
  question_statut: {
    dgid: {
      fr: "🔍 **Vérifier sa situation fiscale**\n\n✅ **En ligne (le plus rapide) :**\n→ sentax.dgid.sn — connectez-vous avec votre NINEA\n→ etax.dgid.sn — déclarations et paiements\n\n🏢 **Au guichet :**\nCentre Fiscal Thiès · Carrefour Dial Diop · 8h-17h\nApporter : CNI + NINEA\n\nQuel est votre NINEA ?",
      wo: "🔍 **Gis sa situation fiscale**\n\n✅ **Internet (bu gën a jaafal) :**\n→ sentax.dgid.sn — dugg ak sa NINEA\n→ etax.dgid.sn\n\n🏢 **Ci guichet :**\nCentre Fiscal Thiès · 8h-17h · Indil CNI + NINEA\n\nLan mooy sa NINEA ?",
    },
  },
  cmu_famille: {
    general: {
      fr: "🏥 **CMU Familiale**\n\nLa CMU familiale couvre toute votre famille avec une seule cotisation.\n\n**Tarifs :**\n- Individuel : **7 000 FCFA/an**\n- Famille (jusqu'à 6 personnes) : **14 000 FCFA/an**\n- Grande famille (+6 personnes) : **20 000 FCFA/an**\n\n**Avantages :**\n- 80% des frais médicaux remboursés\n- Hôpitaux publics + postes de santé\n- Médicaments à prix réduit\n\n📍 **Inscription à Thiès :** Inspection Régionale CMU\n\nVoulez-vous vous inscrire pour une couverture familiale ?",
      wo: "🏥 **CMU Familiale**\n\nCMU familiale day yëgël sa mbokk yep ak cotisation bu dëkk.\n\n**Ñaata :**\n- Yow rek : **7 000 FCFA/at**\n- Famille (ba 6 nit) : **14 000 FCFA/at**\n- Famille bu mag (+6 nit) : **20 000 FCFA/at**\n\n**Avantages :**\n- 80% dépenses santé yi\n- Hôpitaux ak postes santé yi\n\nBëgg nga bind ngir sa mbokk yep ?",
    },
  },
  suivi_demande: {
    general: {
      fr: "🔍 **Suivi de votre demande**\n\nDeux façons de suivre votre dossier :\n\n**Option 1 — En ligne (recommandé) :**\nRendez-vous sur **/suivi** et entrez votre numéro (ex: DEM-2024-001)\nVous verrez l'état en temps réel ✅\n\n**Option 2 — Ici dans le chat :**\nDonnez-moi votre **numéro de suivi** (DEM-XXXX)\nou votre **nom complet** et je cherche pour vous.\n\nQuel est votre numéro de suivi ?",
      wo: "🔍 **Topp sa demande**\n\nJëf yu 2 ngir topp sa dossier :\n\n**Option 1 — Internet (bu gën a baax) :**\nDem ci **/suivi** te bind sa numéro (ex: DEM-2024-001)\nDinaa gis sa statut ci kanam ✅\n\n**Option 2 — Fii ci chat bi :**\nWax ma sa **numéro suivi** (DEM-XXXX)\nwalla sa **tur bu mat** te dinaa sarafal.\n\nLan mooy sa numéro suivi ?",
    },
  },
  demande_inscription: {
    cnss: {
      fr: "📝 **Inscription CNSS**\n\nPour vous inscrire à la CNSS :\n\n**Si vous êtes employeur :**\n1. Formulaire d'immatriculation employeur\n2. NINEA + Registre de commerce\n3. Liste des salariés\n\n**Si vous êtes salarié :**\n1. Votre employeur fait la démarche\n2. CNI + contrat de travail\n\n**Délai :** 15 jours ouvrables\n\nÊtes-vous employeur ou salarié ?",
      wo: "📝 **Bind ci CNSS**\n\nNgir bind ci CNSS :\n\n**Su nga boroom liggéey :**\n1. Formulaire bi\n2. NINEA + Registre de commerce\n3. List salariés yi\n\n**Su nga liggéeykaat :**\n1. Sa boroom liggéey moo lay def\n2. CNI + contrat\n\nNdax boroom liggéey nga walla liggéeykaat?",
    },
  },
};

function getResponse(intention: string, domaine: string, langue: string): string {
  const intentResponses = RESPONSES_PAR_INTENTION[intention];
  if (intentResponses) {
    const domainResponse = intentResponses[domaine] || intentResponses["general"];
    if (domainResponse) {
      return langue === "wolof" ? domainResponse.wo : domainResponse.fr;
    }
  }

  // Fallback enrichi
  if (langue === "wolof") {
    return "Dégg naa sa laaj, waaye bëgg naa gën xam lan la bëgg.\n\nMan naa la ndimbal ci :\n📋 **État civil** — kàrt bëccëg, takk, dee\n🏛️ **DGID** — NINEA, wàll, impôts\n❤️ **CNSS** — bind, allocations, retraite\n🏥 **CMU** — couverture maladie\n🎓 **Bourse** — ndimbal jangalekat\n🪪 **CNI/Passeport** — renouveler\n🔍 **Suivi** — topp sa demande\n\n💡 Jëfandikal boutons yi ci biir wala bind lan la bëgg ci Wolof walla Français.";
  }
  return "Je comprends votre message. Pour mieux vous aider, précisez votre besoin parmi :\n\n📋 **État civil** — actes de naissance, mariage, décès\n🏛️ **DGID** — NINEA, impôts, fiscalité\n❤️ **CNSS** — inscription, allocations, retraite\n🏥 **CMU** — couverture maladie universelle\n🎓 **Bourse d'études** — aide aux étudiants\n🪪 **CNI / Passeport** — renouvellement\n🔍 **Suivi demande** — où en est mon dossier ?\n\n💡 Vous pouvez aussi me parler en **Wolof** ou utiliser les boutons de la page d'accueil.";
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  // Rate limiting : 30 requetes/minute par IP
  const { rateLimit } = await import("@/lib/rate-limit");
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const { allowed, remaining: _remaining } = rateLimit(`chat:${ip}`, 30, 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Trop de requêtes. Veuillez patienter une minute." },
      { status: 429, headers: { "X-RateLimit-Remaining": "0" } }
    );
  }

  const { message, langue_forcee } = await req.json();

  if (!message || typeof message !== "string" || message.length > 2000) {
    logAccess(req, 400);
    return NextResponse.json(
      { error: "Message requis (max 2000 caractères)" },
      { status: 400 }
    );
  }

  // ── Détection rapide par mots-clés (bypass NLP pour cas connus) ──
  const msgLower = message.toLowerCase();
  const isDEMNumero = /^dem-\d{4}-\d{3}/i.test(message.trim());
  const isPasseport = /\b(passeport|passport|renouveler.*cni|cni.*renouveler|carte.*identit|renew|dama begg.*passeport|passeport.*urgent|voyage.*passeport)\b/.test(msgLower);
  const isCMUFamille = /\b(cmu.*famille|famille.*cmu|toute.*famille.*cmu|cmu.*tout|couverture.*maladie|assurance.*maladie)\b/.test(msgLower);
  const isSituationFiscale = /\b(situation fiscale|verifier.*fiscal|ma situation|fiscale.*verifier|etax|sentax)\b/.test(msgLower);

  // Nouveaux cas détectés
  const isRetraiteCNSS = /\b(retraite|pension|retraites|pensioner|age.*retraite|droit.*retraite)\b/.test(msgLower);
  const isOrangeMoney = /\b(orange money|wave|free money|mobile money|payer.*wave|payer.*orange|wave.*payer|orange.*payer|\*144|paiement.*mobile)\b/.test(msgLower);
  const isAllocations = /\b(allocation|allocations|allocation.*familiale|familiale.*allocation|aides.*famille)\b/.test(msgLower);
  const isLieuWolof = /\b(fan la|fu nekk|fan nga|nekk fan|adresse|fan moo nekk)\b/.test(msgLower);
  const isAccidentTravail = /\b(accident.*travail|travail.*accident|blessure.*travail|blesse.*travail)\b/.test(msgLower);
  const isCertificatResidence = /\b(certificat.*residence|residence.*certificat|domicile|justificatif.*domicile|preuve.*adresse|certificat.*domicile)\b/.test(msgLower);
  const isLivretFamille = /\b(livret.*famille|famille.*livret|carnet.*famille|registre.*famille)\b/.test(msgLower);
  const isCarteGrise = /\b(carte.*grise|grise.*carte|immatriculation.*vehicule|vehicule.*immatricul|plaque.*voiture|voiture.*immatricul)\b/.test(msgLower);
  const isCertificatNationalite = /\b(certificat.*nationalite|nationalite.*certificat|nationalite.*senegalaise|preuve.*nationalite)\b/.test(msgLower);
  const isExtrait = /\b(extrait.*naissance|naissance.*extrait|extrait.*registre)\b/.test(msgLower);
  const isEtatCivil = /\b(etat civil.*distance|distance.*etat civil|autre.*ville|autre commune|loin.*commune)\b/.test(msgLower);

  if (isDEMNumero) {
    return NextResponse.json({ response: `🔍 Numéro détecté : **${message.trim()}**\n\nRendez-vous sur **/suivi** pour voir l'état de votre demande en temps réel, ou donnez-moi votre nom complet pour que je cherche dans notre base.`, langue: "francais", tools_used: ["suivi_demande"] });
  }
  if (isPasseport) {
    const r = getResponse("renouvellement_cni", "general", langue_forcee === "wolof" ? "wolof" : "francais");
    return NextResponse.json({ response: r, langue: langue_forcee || "francais", tools_used: ["renouvellement_cni"] });
  }
  if (isCMUFamille) {
    const r = getResponse("cmu_famille", "general", langue_forcee === "wolof" ? "wolof" : "francais");
    return NextResponse.json({ response: r, langue: langue_forcee || "francais", tools_used: ["inscrire_cmu"] });
  }
  if (isSituationFiscale) {
    const r = getResponse("question_statut", "dgid", langue_forcee === "wolof" ? "wolof" : "francais");
    return NextResponse.json({ response: r, langue: langue_forcee || "francais", tools_used: ["verifier_situation_fiscale"] });
  }
  if (isEtatCivil) {
    const r = getResponse("etat_civil_distance", "general", langue_forcee === "wolof" ? "wolof" : "francais");
    return NextResponse.json({ response: r, langue: langue_forcee || "francais", tools_used: ["etat_civil_distance"] });
  }
  // ── Fin détection rapide ──

  // ── Réponses aux nouveaux cas ──
  const langue_det = langue_forcee || "francais";

  if (isRetraiteCNSS) {
    return NextResponse.json({ response: "👴 **Retraite CNSS**\n\n✅ **Conditions :**\n- Âge : 60 ans (hommes) · 55 ans (femmes)\n- Cotisé au moins 20 ans à la CNSS\n\n**Documents à fournir :**\n- Carnet de travail\n- CNI\n- Attestation de cessation d'activité\n\n**Délai de traitement :** 30 jours\n📍 **Agence CNSS Thiès :** Rond-point Colobane · Tél : 33 889 82 00", langue: langue_det, tools_used: ["cnss_retraite"] });
  }
  if (isOrangeMoney) {
    return NextResponse.json({ response: "📱 **Paiement par Mobile Money**\n\n**Wave :**\n→ Ouvrez l'app Wave → Payer → Numéro marchand\n\n**Orange Money :**\n→ Composez `*144#` → Paiement Marchand\n\n**Free Money :**\n→ Composez `*555#` → Paiement\n\n💡 Accepté pour : impôts DGID, timbre fiscal, CMU\n⚠️ Pour l'État Civil (200 FCFA) : payable au guichet ou Wave", langue: langue_det, tools_used: ["mobile_money"] });
  }
  if (isAllocations) {
    return NextResponse.json({ response: "👨‍👩‍👧 **Allocations familiales CNSS**\n\n✅ **Conditions :**\n- Être inscrit à la CNSS\n- Avoir des enfants de moins de 15 ans\n- Employeur qui déclare les salariés\n\n**Montant :** Variable selon le nombre d'enfants\n**Dossier :** À déposer à l'agence CNSS\n\n📍 **Agence Thiès :** Rond-point Colobane\n📞 33 889 82 00", langue: langue_det, tools_used: ["cnss_allocations"] });
  }
  if (isLieuWolof) {
    // Chercher quel service est mentionné
    const serviceMention =
      msgLower.includes("cnss") ? "cnss" :
      msgLower.includes("dgid") || msgLower.includes("wall") ? "dgid" :
      msgLower.includes("mairie") || msgLower.includes("etat civil") ? "etat_civil" :
      msgLower.includes("cmu") ? "cmu" : "general";
    const r = getResponse("question_lieu", serviceMention, "wolof");
    return NextResponse.json({ response: r, langue: "wolof", tools_used: ["question_lieu_wolof"] });
  }
  if (isAccidentTravail) {
    return NextResponse.json({ response: "🚨 **Accident du travail — CNSS**\n\n**Déclarer dans les 48h :**\n1. Informez votre employeur immédiatement\n2. L'employeur déclare à la CNSS sous 48h\n3. Consultez un médecin agréé CNSS\n\n**Documents :**\n- Certificat médical initial\n- Déclaration de l'employeur\n- CNI\n\n📞 **CNSS urgence :** 33 889 82 00\n📍 Agence CNSS Thiès : Rond-point Colobane", langue: langue_det, tools_used: ["cnss_accident"] });
  }
  if (isCertificatResidence) {
    return NextResponse.json({ response: "🏠 **Certificat de résidence / domicile**\n\n✅ **Coût :** Gratuit\n⏱ **Délai :** 1-2 jours\n\n**À apporter :**\n1. CNI valide\n2. Justificatif de domicile (facture CDE, SENELEC, bail...)\n3. Photo d'identité\n\n**Où aller :**\nChef de quartier ou Brigade de Gendarmerie de votre commune\n\n📍 **À Thiès :** Préfecture, Avenue Lamine Guèye · 8h-16h\n\n💡 Requis pour : visa, bourse, inscription scolaire", langue: langue_det, tools_used: ["certificat_residence"] });
  }
  if (isLivretFamille) {
    return NextResponse.json({ response: "📖 **Livret de famille**\n\n**Délivré gratuitement lors du mariage**\nOu à la mairie de votre commune\n\n**À apporter :**\n1. Acte de mariage (ou actes de naissance)\n2. CNI des deux époux\n3. Photos d'identité\n\n✅ **Gratuit** · **3-5 jours**\n📍 Mairie de votre commune · 8h-16h\n\n💡 À compléter à chaque naissance d'enfant", langue: langue_det, tools_used: ["livret_famille"] });
  }
  if (isCarteGrise) {
    return NextResponse.json({ response: "🚗 **Carte grise / Immatriculation véhicule**\n\n**Service :** DTTT (Direction des Transports Terrestres)\n\n**Documents requis :**\n1. Facture d'achat ou certificat de cession\n2. Contrôle technique valide\n3. CNI du propriétaire\n4. Assurance valide\n\n**Coût :** Variable selon cylindrée\n**Délai :** 7-15 jours\n\n📍 **Thiès :** Service des Transports, Carrefour 7\n📞 Rens : 33 951 XX XX · 8h-16h", langue: langue_det, tools_used: ["carte_grise"] });
  }
  if (isCertificatNationalite) {
    return NextResponse.json({ response: "🇸🇳 **Certificat de nationalité sénégalaise**\n\n✅ **Coût :** 2 000 FCFA\n⏱ **Délai :** 7-15 jours\n\n**Documents requis :**\n1. Acte de naissance\n2. CNI\n3. Extrait du casier judiciaire\n4. Photos d'identité\n\n**Où le demander :**\nTribunal Régional de votre région\n\n📍 **Thiès :** Tribunal Régional, Rue 5\n\n💡 Requis pour : visa long séjour, naturalisation étrangère", langue: langue_det, tools_used: ["certificat_nationalite"] });
  }
  if (isExtrait) {
    return NextResponse.json({ response: "📋 **Extrait d'acte de naissance**\n\nL'extrait est une copie certifiée de votre acte de naissance.\n\n✅ **200 FCFA** · **3-5 jours**\n\n**À apporter :**\n1. CNI ou passeport\n2. Timbre fiscal 200 FCFA\n\n📍 **Mairie de votre commune** (lieu de naissance)\n🕐 Lundi-Vendredi 8h-16h\n\n⚠️ Pas dans votre ville natale ? Répondez **'état civil distance'**\n\n💡 Soumettez ici → venez uniquement retirer !", langue: langue_det, tools_used: ["extrait_naissance"] });
  }

  // Créer la trace MCP pour cet échange
  const trace = createTrace(message, langue_forcee);

  // Tenter d'utiliser l'API NLP Python
  const nlpAvailable = await checkNLPHealth();

  if (nlpAvailable) {
    try {
      const nlpStart = Date.now();
      const analyse = await analyserMessage(message);
      const nlpTime = Date.now() - nlpStart;
      const { langue, intention, entites, action_mcp } = analyse.analyse;

      // Respecter la langue choisie manuellement par l'utilisateur
      const langueFinale = langue_forcee || langue.langue;

      const response = getResponse(
        intention.intention,
        intention.domaine,
        langueFinale
      );

      // Remplir la trace MCP — échange NLP
      trace.nlp_analysis = {
        mode: "python_api",
        request_to_nlp: {
          method: "POST",
          url: `${process.env.NLP_API_URL || "http://localhost:8000"}/analyser`,
          body: { texte: message },
        },
        response_from_nlp: {
          langue: { langue: langue.langue, confiance: langue.confiance, methode: langue.methode },
          intention: { intention: intention.intention, confiance: intention.confiance, domaine: intention.domaine },
          entites,
        },
        langue_finale: langueFinale,
        processing_time_ms: nlpTime,
      };

      // Trace MCP — routage vers le bon serveur
      trace.mcp_routing = {
        serveur_cible: action_mcp.serveur || "orchestrateur",
        tools_invoked: action_mcp.tools,
        description: action_mcp.description,
        formulaire: action_mcp.formulaire,
      };

      // Trace MCP — réponse
      trace.mcp_response = {
        status: "success",
        response_text: response.substring(0, 200) + (response.length > 200 ? "..." : ""),
        langue_reponse: langueFinale,
        intent_resolved: intention.intention,
        domaine_resolved: intention.domaine,
      };

      // Log conversation en base
      const dbSaved = await prisma.conversationLog.create({
        data: {
          message: message.substring(0, 500),
          langue: langue.langue,
          intent: intention.intention,
          domaine: intention.domaine,
          ip: req.headers.get("x-forwarded-for") || null,
        },
      }).then(() => true).catch(() => false);

      trace.db_log.saved = dbSaved;
      trace.total_processing_time_ms = Date.now() - startTime;

      // Sauvegarder la trace
      addToSession(trace);

      return NextResponse.json({
        response,
        langue: langueFinale,
        intent: intention.intention,
        domaine: intention.domaine,
        confiance: intention.confiance,
        tools_used: action_mcp.tools,
        serveur_mcp: action_mcp.serveur,
        entites: entites,
        nlp_mode: "python_api",
        trace_id: trace.trace_id,
      });
    } catch {
      // Fallback si erreur API
    }
  }

  // Fallback : orchestrateur simulé local
  const fallbackStart = Date.now();
  const result = processMessage(message, langue_forcee);
  const fallbackTime = Date.now() - fallbackStart;

  // Remplir la trace en mode fallback
  trace.nlp_analysis = {
    mode: "local_fallback",
    langue_finale: result.langue,
    processing_time_ms: fallbackTime,
  };
  trace.mcp_routing = {
    serveur_cible: "orchestrateur_local",
    tools_invoked: result.tools_used,
    description: `Fallback local — intent: ${result.intent}`,
  };
  trace.mcp_response = {
    status: "fallback",
    response_text: result.response.substring(0, 200) + (result.response.length > 200 ? "..." : ""),
    langue_reponse: result.langue,
    intent_resolved: result.intent,
  };

  // Log conversation en base (mode fallback)
  const dbSaved = await prisma.conversationLog.create({
    data: {
      message: message.substring(0, 500),
      langue: result.langue || "francais",
      intent: result.intent || null,
      domaine: null,
      ip: req.headers.get("x-forwarded-for") || null,
    },
  }).then(() => true).catch(() => false);

  trace.db_log.saved = dbSaved;
  trace.total_processing_time_ms = Date.now() - startTime;

  // Sauvegarder la trace
  addToSession(trace);

  logAccess(req, 200);

  return NextResponse.json({
    response: result.response,
    langue: result.langue,
    intent: result.intent,
    tools_used: result.tools_used,
    nlp_mode: "local_fallback",
    trace_id: trace.trace_id,
  });
}
