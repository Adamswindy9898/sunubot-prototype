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

    return NextResponse.json({
      success: true,
      demande: {
        numero_suivi: demande.numero_suivi,
        statut: demande.statut,
        date_soumission: demande.date_soumission,
        date_prevue: demande.date_prevue,
        lieu_retrait: demande.lieu_retrait,
        delai: "1 jour ouvrable",
      },
    });
  }

  if (action === "suivre") {
    const { numero_suivi } = body;

    if (!numero_suivi) {
      return NextResponse.json({ error: "Numero de suivi requis" }, { status: 400 });
    }

    const demande = await rechercherDemande(numero_suivi);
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
