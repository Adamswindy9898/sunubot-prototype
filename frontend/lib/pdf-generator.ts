"use client";

// Génération PDF côté client avec jsPDF v4
// jsPDF v4 exporte la classe comme export default

export interface RecepissePDFData {
  reference: string;
  type: string;
  service: string;
  nom: string;
  prenom: string;
  telephone?: string;
  dateCreation: string;
  statut: "recu" | "en_cours" | "valide" | "rejete" | "disponible";
  details?: Record<string, string>;
  langue?: string;
}

const STATUT_FR: Record<string, string> = {
  recu: "Recu — En attente",
  en_cours: "En cours de traitement",
  valide: "Valide — Finalisation",
  rejete: "Rejete",
  disponible: "Disponible — A retirer",
};

const SERVICE_INFO: Record<string, { fr: string; logo: string; couleur: string }> = {
  CNSS:       { fr: "Caisse Nationale de Securite Sociale", logo: "CNSS", couleur: "#C0392B" },
  DGID:       { fr: "Direction Generale des Impots et Domaines", logo: "DGID", couleur: "#E67E22" },
  NINEA:      { fr: "Registre National des Entreprises (NINEA)", logo: "NINEA", couleur: "#D35400" },
  EDUCATION:  { fr: "Ministere de l'Education Nationale", logo: "MEN", couleur: "#27AE60" },
  SANTE:      { fr: "Ministere de la Sante (CMU)", logo: "CMU", couleur: "#8E44AD" },
  ETAT_CIVIL: { fr: "Direction de l'Etat Civil", logo: "EC", couleur: "#2980B9" },
  BOURSE:     { fr: "Bourse d'Etudes Nationales", logo: "MEN", couleur: "#27AE60" },
  CMU:        { fr: "Couverture Maladie Universelle", logo: "CMU", couleur: "#8E44AD" },
};

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [31, 92, 153];
}

function statutColor(s: string): [number, number, number] {
  const map: Record<string, [number, number, number]> = {
    recu:       [41, 128, 185],
    en_cours:   [243, 156, 18],
    valide:     [39, 174, 96],
    rejete:     [192, 57, 43],
    disponible: [22, 160, 133],
  };
  return map[s] || [100, 100, 100];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Doc = any;

function sectionTitle(doc: Doc, title: string, x: number, y: number, w: number) {
  doc.setFillColor(31, 92, 153);
  doc.rect(x, y, w, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(title, x + 4, y + 5);
}

function tableRows(doc: Doc, rows: string[][], x: number, y: number, w: number): number {
  rows.forEach(([label, value], i) => {
    const ry = y + i * 9;
    const shade = i % 2 === 0 ? 250 : 255;
    doc.setFillColor(shade, shade, shade);
    doc.rect(x, ry, w, 8, "F");
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.2);
    doc.rect(x, ry, w, 8, "D");
    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(label, x + 3, ry + 5.5);
    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "bold");
    doc.text(value || "—", x + w / 2, ry + 5.5);
  });
  return y + rows.length * 9;
}

export async function genererRecepissePDF(data: RecepissePDFData): Promise<void> {
  const jsPDFModule = await import("jspdf");
  // jsPDF v4 : export default
  const JsPDF = (jsPDFModule as unknown as { default: new (opts: object) => Doc }).default;
  const doc: Doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const svcKey = data.service.toUpperCase();
  const svc = SERVICE_INFO[svcKey] || { fr: data.service, logo: data.service, couleur: "#1F5C99" };
  const pageW = 210;
  const margin = 18;
  const contentW = pageW - margin * 2;

  // ── Bandeau supérieur officiel ──────────────────────────────────
  doc.setFillColor(10, 42, 74); // bleu nuit
  doc.rect(0, 0, pageW, 32, "F");

  // Drapeau sénégalais (vert/or/rouge + étoile)
  const flagX = margin;
  const flagY = 5;
  const flagW = 22;
  const flagH = 15;
  doc.setFillColor(0, 154, 68);   // vert
  doc.rect(flagX, flagY, flagW / 3, flagH, "F");
  doc.setFillColor(252, 209, 22);  // or
  doc.rect(flagX + flagW / 3, flagY, flagW / 3, flagH, "F");
  doc.setFillColor(220, 36, 31);   // rouge
  doc.rect(flagX + (2 * flagW) / 3, flagY, flagW / 3, flagH, "F");
  // Étoile verte au centre du jaune
  const starX = flagX + flagW / 2;
  const starY = flagY + flagH / 2;
  const r1 = 2.5; const r2 = 1.1;
  const pts: number[] = [];
  for (let k = 0; k < 10; k++) {
    const angle = (k * 36 - 90) * Math.PI / 180;
    const r = k % 2 === 0 ? r1 : r2;
    pts.push(starX + r * Math.cos(angle), starY + r * Math.sin(angle));
  }
  doc.setFillColor(0, 154, 68);
  doc.triangle(pts[0], pts[1], pts[4], pts[5], pts[8], pts[9], "F");
  doc.triangle(pts[0], pts[1], pts[2], pts[3], pts[8], pts[9], "F");
  doc.triangle(pts[2], pts[3], pts[6], pts[7], pts[8], pts[9], "F");
  doc.triangle(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7], "F");
  doc.triangle(pts[0], pts[1], pts[2], pts[3], pts[6], pts[7], "F");

  // Texte officiel
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("REPUBLIQUE DU SENEGAL", flagX + flagW + 5, 11);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "italic");
  doc.text("un Peuple — un But — une Foi", flagX + flagW + 5, 17);

  // SunuBot à droite
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("SunuBot", pageW - margin, 11, { align: "right" });
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text("Services Administratifs Numeriques", pageW - margin, 17, { align: "right" });
  doc.text("Memoire M2 IA — Universite de Thies", pageW - margin, 22, { align: "right" });

  // Ligne de séparation dorée
  doc.setDrawColor(252, 209, 22);
  doc.setLineWidth(1);
  doc.line(0, 32, pageW, 32);

  // Titre du document
  doc.setFillColor(245, 247, 250);
  doc.rect(0, 32, pageW, 18, "F");
  doc.setTextColor(10, 42, 74);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("RECEPISSE DE DEMANDE ADMINISTRATIVE", pageW / 2, 43, { align: "center" });

  // Bandeau service coloré
  const [sr, sg, sb] = hexToRgb(svc.couleur);
  doc.setFillColor(sr, sg, sb);
  doc.rect(0, 50, pageW, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(`${svc.logo} — ${svc.fr}`, pageW / 2, 56.5, { align: "center" });

  // Référence
  let y = 70;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(31, 92, 153);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, y, contentW, 22, 3, 3, "FD");
  doc.setTextColor(100, 100, 100);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("NUMERO DE REFERENCE", margin + 8, y + 7);
  doc.setTextColor(31, 92, 153);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(data.reference, margin + 8, y + 16);

  // Badge statut
  const statutText = STATUT_FR[data.statut] || data.statut;
  const [cr, cg, cb] = statutColor(data.statut);
  doc.setFillColor(cr, cg, cb);
  doc.roundedRect(pageW - margin - 60, y + 5, 60, 12, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text(statutText, pageW - margin - 30, y + 12.5, { align: "center" });

  // Informations demandeur
  y += 30;
  sectionTitle(doc, "INFORMATIONS DU DEMANDEUR", margin, y, contentW);
  y += 10;
  const infoRows: string[][] = [
    ["Nom complet", `${data.prenom} ${data.nom}`],
    ["Type de demande", data.type],
    ["Service concerne", svc.fr],
    ["Date de depot", data.dateCreation],
    ...(data.telephone ? [["Telephone", data.telephone]] : []),
  ];
  y = tableRows(doc, infoRows, margin, y, contentW);

  // Détails
  if (data.details && Object.keys(data.details).length > 0) {
    y += 6;
    sectionTitle(doc, "DETAILS DE LA DEMANDE", margin, y, contentW);
    y += 10;
    const detailRows = Object.entries(data.details).filter(([, v]) => v).map(([k, v]) => [k, v]);
    if (detailRows.length > 0) y = tableRows(doc, detailRows, margin, y, contentW);
  }

  // Barre de progression
  y += 8;
  sectionTitle(doc, "SUIVI DE TRAITEMENT", margin, y, contentW);
  y += 12;
  const steps = [
    { key: "recu", label: "Recu" },
    { key: "en_cours", label: "En cours" },
    { key: "valide", label: "Valide" },
    { key: "disponible", label: "Disponible" },
  ];
  const currentIdx = steps.findIndex((s) => s.key === data.statut);
  const stepW = contentW / steps.length;
  steps.forEach((step, i) => {
    const sx = margin + i * stepW;
    const active = i <= currentIdx && data.statut !== "rejete";
    const isCurrent = i === currentIdx;
    doc.setFillColor(active ? sr : 220, active ? sg : 220, active ? sb : 220);
    doc.circle(sx + stepW / 2, y, isCurrent ? 5 : 4, "F");
    if (i < steps.length - 1) {
      doc.setDrawColor(active && i < currentIdx ? sr : 200, active && i < currentIdx ? sg : 200, active && i < currentIdx ? sb : 200);
      doc.setLineWidth(1);
      doc.line(sx + stepW / 2 + 5, y, sx + stepW + stepW / 2 - 5, y);
    }
    doc.setTextColor(active ? 31 : 150, active ? 92 : 150, active ? 153 : 150);
    doc.setFont("helvetica", isCurrent ? "bold" : "normal");
    doc.setFontSize(7.5);
    doc.text(step.label, sx + stepW / 2, y + 8, { align: "center" });
  });

  // Instructions
  y += 20;
  doc.setFillColor(235, 245, 255);
  doc.setDrawColor(31, 92, 153);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentW, 28, 2, 2, "FD");
  doc.setTextColor(31, 92, 153);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("INSTRUCTIONS IMPORTANTES", margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(7.5);
  [
    "Conservez ce recepisse — il fait office de preuve de depot de votre demande.",
    "Votre numero de reference vous permettra de suivre l'etat d'avancement.",
    "Pour tout renseignement, presentez-vous avec ce document et une piece d'identite.",
    "Delai de traitement indicatif : 3 a 15 jours ouvrables selon le service.",
  ].forEach((line, i) => doc.text(`• ${line}`, margin + 4, y + 14 + i * 5));

  // ── Section QR code et suivi ──────────────────────────────────
  y += 8;
  doc.setFillColor(240, 247, 255);
  doc.setDrawColor(31, 92, 153);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentW, 20, 2, 2, "FD");
  // QR code simulé (carré avec motif)
  const qrX = margin + 4;
  const qrY = y + 3;
  const qrSize = 14;
  doc.setFillColor(10, 42, 74);
  doc.rect(qrX, qrY, qrSize, qrSize, "F");
  doc.setFillColor(255, 255, 255);
  [[0,0],[4,0],[8,0],[0,4],[4,4],[8,8],[4,8]].forEach(([dx,dy]) => {
    doc.rect(qrX + 1.5 + dx * 1.2, qrY + 1.5 + dy * 1.2, 1.1, 1.1, "F");
  });
  doc.setFillColor(252, 209, 22);
  doc.rect(qrX, qrY + qrSize - 1, qrSize, 1, "F");
  // Texte à côté
  doc.setTextColor(31, 92, 153);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text("Verification en ligne :", qrX + qrSize + 4, y + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(60, 60, 60);
  doc.text(`Rendez-vous sur SunuBot > Suivi > Entrez : ${data.reference}`, qrX + qrSize + 4, y + 13);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(100, 100, 100);
  doc.text("Presentez ce document au guichet avec votre CNI ou passeport.", qrX + qrSize + 4, y + 18);

  // ── Pied de page officiel ──────────────────────────────────────
  const footerY = 277;
  // Bandeau vert/or/rouge en pied
  doc.setFillColor(0, 154, 68);
  doc.rect(0, footerY - 2, pageW / 3, 4, "F");
  doc.setFillColor(252, 209, 22);
  doc.rect(pageW / 3, footerY - 2, pageW / 3, 4, "F");
  doc.setFillColor(220, 36, 31);
  doc.rect((pageW * 2) / 3, footerY - 2, pageW / 3, 4, "F");

  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.1);
  doc.line(margin, footerY + 3, pageW - margin, footerY + 3);
  doc.setTextColor(150, 150, 150);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6.5);
  doc.text(
    `Document genere le ${data.dateCreation} · SunuBot v2.0 · Memoire M2 IA — Universite de Thies · Adama GAYE`,
    pageW / 2, footerY + 7, { align: "center" }
  );
  doc.text(
    "RECEPISSE ELECTRONIQUE — Valeur probatoire selon decret n° 2008-718 sur les transactions electroniques au Senegal",
    pageW / 2, footerY + 12, { align: "center" }
  );

  doc.save(`sunubot-recepisse-${data.reference.replace(/[\\/]/g, "-")}.pdf`);
}
