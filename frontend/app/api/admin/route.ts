import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const ADMIN_PASS = process.env.ADMIN_PASSWORD || "admin2024";

function checkAuth(req: NextRequest): boolean {
  const auth = req.headers.get("x-admin-token");
  return auth === ADMIN_PASS;
}

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  const section = req.nextUrl.searchParams.get("section") || "stats";

  if (section === "stats") {
    const [totalDemandesCompte, totalComptes, totalCitoyens, totalConversations, demandesParStatut, demandesParService] = await Promise.all([
      prisma.demande.count(),
      prisma.compte.count(),
      prisma.citoyen.count(),
      prisma.conversationLog.count(),
      prisma.demande.groupBy({ by: ["statut"], _count: true }),
      prisma.demande.groupBy({ by: ["service"], _count: true }),
    ]);

    const serviceRecordCount = await prisma.serviceRecord.count({ where: { type: "etat_civil" } });
    const totalDemandes = totalDemandesCompte + serviceRecordCount;

    // Demandes en retard (> 5 jours, non résolues)
    const cinqJoursAvant = new Date();
    cinqJoursAvant.setDate(cinqJoursAvant.getDate() - 5);
    const [retardDemandes, retardSR] = await Promise.all([
      prisma.demande.count({
        where: { statut: { in: ["SOUMISE", "EN_COURS"] }, createdAt: { lt: cinqJoursAvant } },
      }),
      prisma.serviceRecord.count({
        where: { type: "etat_civil", statut: { in: ["soumise", "actif", "en_traitement"] }, createdAt: { lt: cinqJoursAvant } },
      }),
    ]);
    const demandesEnRetard = retardDemandes + retardSR;

    // Délai moyen de traitement (en jours) pour les demandes résolues
    const demandesResolues = await prisma.demande.findMany({
      where: { statut: { in: ["VALIDE", "DISPONIBLE", "RETIREE"] } },
      select: { createdAt: true, updatedAt: true },
      take: 100,
    });
    const delaiMoyen = demandesResolues.length > 0
      ? Math.round(demandesResolues.reduce((sum, d) => {
          return sum + (d.updatedAt.getTime() - d.createdAt.getTime()) / (1000 * 60 * 60 * 24);
        }, 0) / demandesResolues.length * 10) / 10
      : null;

    const [convosParLangue, convosParIntent] = await Promise.all([
      prisma.conversationLog.groupBy({ by: ["langue"], _count: { id: true } }),
      prisma.conversationLog.groupBy({ by: ["intent"], _count: { id: true }, orderBy: { _count: { id: "desc" } }, take: 8 }),
    ]);

    // Conversations des 7 derniers jours
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentConvos = await prisma.conversationLog.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true },
    });
    const convosParJour: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      convosParJour[d.toISOString().split("T")[0]] = 0;
    }
    for (const c of recentConvos) {
      const jour = c.createdAt.toISOString().split("T")[0];
      if (convosParJour[jour] !== undefined) convosParJour[jour]++;
    }

    return NextResponse.json({
      totalDemandes,
      totalComptes,
      totalCitoyens,
      totalConversations,
      totalServiceRecords: serviceRecordCount,
      demandesEnRetard,
      delaiMoyen,
      demandesParStatut: demandesParStatut.map((g) => ({ statut: g.statut, count: g._count })),
      demandesParService: demandesParService.map((g) => ({ service: g.service, count: g._count })),
      convosParLangue: convosParLangue.map((g) => ({ langue: g.langue, count: g._count.id })),
      convosParIntent: convosParIntent.map((g) => ({ intent: g.intent || "inconnu", count: g._count.id })),
      convosParJour: Object.entries(convosParJour).map(([jour, count]) => ({ jour, count })),
    });
  }

  if (section === "demandes") {
    const [demandes, serviceRecords] = await Promise.all([
      prisma.demande.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { compte: { select: { nom: true, prenom: true, email: true, telephone: true } } },
      }),
      prisma.serviceRecord.findMany({
        where: { type: { in: ["etat_civil", "dgid", "cnss", "cmu", "bourse"] } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const statutMap: Record<string, string> = {
      soumise: "recu", actif: "recu", en_traitement: "en_cours",
      prete: "disponible", retiree: "valide",
    };

    const demandesItems = demandes.map((d) => ({
      id: d.id,
      reference: d.reference,
      type: d.type,
      service: d.service,
      statut: d.statut.toLowerCase(),
      utilisateur: d.compte ? `${d.compte.prenom} ${d.compte.nom}` : "Anonyme",
      // Lire donnees pour récupérer téléphone/email même sans compte
      donnees: d.details ? (() => { try { return JSON.parse(d.details); } catch { return {}; } })() : {},
      email: d.compte?.email || (() => { try { const dd = JSON.parse(d.details || "{}"); return dd.email || null; } catch { return null; } })(),
      telephone: d.compte?.telephone || (() => { try { const dd = JSON.parse(d.details || "{}"); return dd.telephone || null; } catch { return null; } })(),
      prenom: d.compte?.prenom || (() => { try { const dd = JSON.parse(d.details || "{}"); return dd.prenom || ""; } catch { return ""; } })(),
      nom: d.compte?.nom || (() => { try { const dd = JSON.parse(d.details || "{}"); return dd.nom || ""; } catch { return ""; } })(),
      date: d.dateCreation,
    }));

    const srItems = serviceRecords.map((sr) => {
      let data: Record<string, string> = {};
      try { data = JSON.parse(sr.data); } catch { /* skip */ }

      // État Civil : donnees est double-encodé dans data.donnees
      // DGID/CNSS/CMU/Bourse : region est directement dans data
      let donnees: Record<string, string> = {};
      if (sr.type === "etat_civil") {
        try { donnees = JSON.parse(data.donnees || "{}"); } catch { /* skip */ }
      } else {
        // Pour DGID/CNSS/CMU/Bourse, data contient directement region/commune_residence
        donnees = data;
      }

      const serviceMap: Record<string, string> = {
        etat_civil: "ETAT_CIVIL",
        dgid: "DGID",
        cnss: "CNSS",
        cmu: "CMU",
        bourse: "BOURSE",
      };

      const typeLabel: Record<string, string> = {
        etat_civil: data.type_document?.replace(/_/g, " ") || "acte_naissance",
        dgid: `NINEA - ${data.activite || "Activité commerciale"}`,
        cnss: `CNSS - ${data.type || "Salarié"}`,
        cmu: `CMU - ${data.type_menage || "Individuel"}`,
        bourse: `Bourse - ${data.niveau || "L1"}`,
      };

      return {
        id: `sr:${sr.id}`,
        reference: sr.reference,
        type: typeLabel[sr.type] || sr.type,
        service: serviceMap[sr.type] || "ETAT_CIVIL",
        statut: statutMap[sr.statut?.toLowerCase()] || "recu",
        utilisateur: `${sr.prenom} ${sr.nom}`,
        email: donnees.email || data.email || null,
        telephone: sr.telephone || donnees.telephone || data.telephone || null,
        prenom: sr.prenom,
        nom: sr.nom,
        date: sr.createdAt.toISOString().split("T")[0],
        donnees: { ...donnees, lieu_retrait: data.lieu_retrait || "", date_prevue: data.date_prevue || "" },
      };
    });

    const all = [...demandesItems, ...srItems]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 50);

    return NextResponse.json({ demandes: all });
  }

  if (section === "users") {
    const comptes = await prisma.compte.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { demandes: true } } },
    });

    return NextResponse.json({
      users: comptes.map((c) => ({
        id: c.id,
        nom: `${c.prenom} ${c.nom}`,
        email: c.email,
        telephone: c.telephone,
        dateInscription: c.dateInscription,
        demandesCount: c._count.demandes,
      })),
    });
  }

  if (section === "logs") {
    const logs = await prisma.accessLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      logs: logs.map((l) => ({
        id: l.id,
        heure: l.createdAt.toISOString().split("T")[1]?.split(".")[0] || "",
        action: `${l.method} ${l.path}`,
        utilisateur: l.compteId || "anonyme",
        ip: l.ip || "unknown",
        statut: l.statut >= 400 ? "erreur" : l.statut >= 300 ? "warn" : "ok",
      })),
    });
  }

  if (section === "conversations") {
    const convos = await prisma.conversationLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      conversations: convos.map((c) => ({
        id: c.id,
        message: c.message.substring(0, 100),
        langue: c.langue,
        intent: c.intent,
        domaine: c.domaine,
        date: c.createdAt.toISOString(),
      })),
    });
  }

  return NextResponse.json({ error: "Section inconnue" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  const body = await req.json();
  const { demandeId, statut } = body;

  if (!demandeId || !statut) {
    return NextResponse.json({ error: "demandeId et statut requis" }, { status: 400 });
  }

  // Distinguer ServiceRecord (id préfixé "sr:") vs Demande classique
  if (demandeId.startsWith("sr:")) {
    const srId = demandeId.slice(3);
    const srStatutMap: Record<string, string> = {
      recu: "soumise", en_cours: "en_traitement",
      disponible: "prete", valide: "retiree", rejete: "retiree",
    };
    const sr = await prisma.serviceRecord.update({
      where: { id: srId },
      data: { statut: srStatutMap[statut] || statut },
    });
    // Notifier par WhatsApp/SMS si téléphone disponible
    if (sr.telephone) {
      const { envoyerWhatsApp } = await import("@/lib/notifications");
      envoyerWhatsApp({
        destinataire: { nom: sr.nom, prenom: sr.prenom, telephone: sr.telephone },
        type: statut === "disponible" ? "document_pret" : "statut_update",
        reference: sr.reference,
        service: "ETAT_CIVIL",
        statut,
      }).catch(() => {});
    }
    return NextResponse.json({ success: true });
  }

  const demande = await prisma.demande.update({
    where: { id: demandeId },
    data: { statut: statut.toUpperCase(), dateMiseAJour: new Date().toISOString().split("T")[0] },
    include: { compte: { select: { nom: true, prenom: true, email: true, telephone: true } } },
  });

  // Notifier le citoyen du changement de statut
  if (demande.compte) {
    const { envoyerEmail, envoyerWhatsApp } = await import("@/lib/notifications");
    const notifData = {
      destinataire: {
        nom: demande.compte.nom,
        prenom: demande.compte.prenom,
        email: demande.compte.email,
        telephone: demande.compte.telephone,
      },
      type: statut === "disponible" ? "document_pret" as const : "statut_update" as const,
      reference: demande.reference,
      service: demande.service,
      statut,
    };
    Promise.allSettled([envoyerEmail(notifData), envoyerWhatsApp(notifData)]).catch(() => {});
  }

  return NextResponse.json({ success: true });
}
