import { NextRequest, NextResponse } from "next/server";
import { rechercherCitoyen, soumettreDemande, rechercherDemande, type Citoyen } from "@/lib/data-citoyens";
import { logAccess } from "@/lib/access-log";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action } = body;

  if (action === "soumettre") {
    const { nom, prenom, type_document, donnees } = body;

    if (!nom || !prenom) {
      return NextResponse.json({ error: "Nom et prenom requis" }, { status: 400 });
    }

    // 1. Chercher une correspondance exacte (nom ET prénom)
    const resultats = await rechercherCitoyen(`${prenom} ${nom}`);
    const nomNorm = nom.trim().toUpperCase();
    const prenomNorm = prenom.trim().toLowerCase();
    const exact = resultats.find(
      (c) => c.nom.toUpperCase() === nomNorm && c.prenom.toLowerCase() === prenomNorm
    );

    // 2. Si pas de correspondance exacte → créer un citoyen temporaire avec les données soumises
    const citoyen: Citoyen = exact ?? {
      id: `tmp-${Date.now()}`,
      numero_acte: "",
      nom: nomNorm,
      prenom: prenom.trim(),
      date_naissance: donnees?.date_naissance || "",
      lieu_naissance: donnees?.lieu_naissance || "",
      nom_pere: donnees?.nom_pere || "",
      nom_mere: donnees?.nom_mere || "",
      commune: donnees?.lieu_naissance || "",
      centre_etat_civil: `Centre d'État Civil de ${donnees?.lieu_naissance || "votre commune"}`,
      date_declaration: new Date().toISOString().split("T")[0],
    };

    const demande = await soumettreDemande(citoyen, type_document || "acte_naissance", { ...donnees, telephone: donnees?.telephone || "" });

    // Envoyer confirmation même sans compte — utilise email/tel du formulaire
    const emailContact = donnees?.email || "";
    const telContact   = donnees?.telephone || "";
    if (emailContact || telContact) {
      const { notifier } = await import("@/lib/notifications");
      notifier({
        destinataire: { nom: citoyen.nom, prenom: citoyen.prenom, email: emailContact, telephone: telContact },
        type: "confirmation_demande",
        reference: demande.numero_suivi,
        service: type_document || "acte_naissance",
        langue: donnees?.langue || "francais",
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      demande: {
        numero_suivi: demande.numero_suivi,
        statut: demande.statut,
        date_soumission: demande.date_soumission,
        date_prevue: demande.date_prevue,
        lieu_retrait: demande.lieu_retrait,
        delai: "1 jour ouvrable",
        email_contact: emailContact,
        tel_contact: telContact,
      },
    });
  }

  if (action === "suivre") {
    const { numero_suivi } = body;

    if (!numero_suivi) {
      return NextResponse.json({ error: "Numero de suivi requis" }, { status: 400 });
    }

    // Recherche par numéro DEM-XXXX ou par téléphone
    const isTel = /^(\+221|221)?[0-9]{9,}$/.test(numero_suivi.replace(/\s/g, ""));
    const isECNumero = /^EC-/i.test(numero_suivi.trim());
    let demande = await rechercherDemande(numero_suivi);

    // Si EC-XXXX → recherche dans la table Citoyen (inscription état civil)
    if (!demande && isECNumero) {
      const prisma = (await import("@/lib/prisma")).default;
      const citoyen = await prisma.citoyen.findFirst({
        where: { numero_acte: { contains: numero_suivi.trim() } },
      });
      if (citoyen) {
        return NextResponse.json({
          success: true,
          demande: {
            numero_suivi: citoyen.numero_acte,
            nom: citoyen.nom,
            prenom: citoyen.prenom,
            type_document: "Inscription État Civil",
            statut: "valide",
            statut_label: "Inscrit — Acte enregistré",
            date_soumission: new Date().toISOString().split("T")[0],
            date_prevue: new Date().toISOString().split("T")[0],
            lieu_retrait: `Centre d'État Civil de ${citoyen.lieu_naissance || citoyen.commune}`,
          },
        });
      }
    }

    // Si pas trouvé par référence et ressemble à un tel → chercher dans les données
    if (!demande && isTel) {
      const prisma = (await import("@/lib/prisma")).default;
      const cleanTel = numero_suivi.replace(/\s/g, "").replace(/^221/, "");
      const records = await prisma.serviceRecord.findMany({
        where: { data: { contains: cleanTel } },
        orderBy: { createdAt: "desc" },
        take: 1,
      });
      if (records.length > 0) demande = await rechercherDemande(records[0].reference);
    }

    if (!demande) {
      return NextResponse.json({ error: "Demande non trouvee" }, { status: 404 });
    }

    const statutLabels: Record<string, string> = {
      soumise: "Soumise - En attente de traitement",
      en_traitement: "En cours de traitement",
      prete: "Prete - A retirer",
      retiree: "Retiree",
    };

    return NextResponse.json({
      success: true,
      demande: {
        numero_suivi: demande.numero_suivi,
        nom: demande.nom,
        prenom: demande.prenom,
        type_document: demande.type_document,
        statut: demande.statut,
        statut_label: statutLabels[demande.statut] || demande.statut,
        date_soumission: demande.date_soumission,
        date_prevue: demande.date_prevue,
        lieu_retrait: demande.lieu_retrait,
      },
    });
  }

  logAccess(req, 400);
  return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
}
