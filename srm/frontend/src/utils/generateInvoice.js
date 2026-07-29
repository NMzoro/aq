import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import ArabicReshaper from 'arabic-reshaper'
import { calculerTarification, formatMAD } from './tarification'

// >>> 1. Import your converted Arabic font here (see instructions) <<<
import { registerAmiriFont } from '../fonts/amiri.js'

// ---------------------------------------------------------------------------
// Palette (identique au reste du document)
// ---------------------------------------------------------------------------
const BLACK = [0, 0, 0]
const INK = [17, 24, 39]
const SLATE = [71, 85, 105]
const ACCENT = [2, 96, 122]
const BORDER = [0, 0, 0]
const GREY_HEAD = [235, 238, 241]
const GREY_BAND = [220, 226, 231]
const TOTAL_BG = [212, 224, 232]
const WHITE = [255, 255, 255]
const NAVY = [30, 58, 95]        // bandeau bleu foncé "Agence de Services" / "طرق الأداء"
const AMBER = [251, 191, 36]     // filet jaune décoratif (bande énergie)

// ---------------------------------------------------------------------------
// Arabe : reshaping (formes liées) + inversion pour affichage RTL correct
// jsPDF ne fait pas de bidi automatique : on doit reformer les lettres
// (isolée/initiale/médiane/finale) puis inverser l'ordre des caractères
// avant de dessiner, en alignant à droite.
// ---------------------------------------------------------------------------
function ar(text) {
  const reshaped = ArabicReshaper.convertArabic(text)
  return reshaped.split('').reverse().join('')
}

function registerArabicFont(doc) {
  registerAmiriFont(doc)
}

function setArabicFont(doc, size = 8.5, color = INK) {
  doc.setFont('Amiri', 'normal') // nécessite registerArabicFont() appelé une fois
  doc.setFontSize(size)
  doc.setTextColor(...color)
}

function setLatinFont(doc, style = 'normal', size = 8.5, color = INK) {
  doc.setFont('helvetica', style)
  doc.setFontSize(size)
  doc.setTextColor(...color)
}

// ---------------------------------------------------------------------------
// Bloc d'en-tête commun : logo + bandeau "Facture / Prévision" (inchangé)
// ---------------------------------------------------------------------------
function drawTopHeader(doc, { titre, numero, margin, pageW }) {
  const headerY = margin
  const headerH = 22
  let textStartX = margin + 26

  autoTable(doc, {
    startY: headerY,
    margin: { left: textStartX, right: margin },
    body: [[titre, String(numero || 'XXXXXXX')]],
    theme: 'grid',
    styles: {
      lineColor: BORDER,
      lineWidth: 0.4,
      cellPadding: 4,
      fontSize: 12,
      textColor: INK,
      valign: 'middle',
    },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'left', cellWidth: (pageW - textStartX - margin) * 0.6 },
      1: { fontStyle: 'bold', halign: 'center', fontSize: 15, textColor: ACCENT, cellWidth: (pageW - textStartX - margin) * 0.4 },
    },
  })

  return headerY + headerH
}

function drawSectionTitle(doc, { title, x, y }) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text(title, x, y)
  doc.setFont('helvetica', 'normal')
}

function drawClientInfo(doc, client, margin, pageW, y) {
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: [
      ['Client', client.nom || client.client_nom || '-', 'ID Client', String(client.client_id || client.id || '-')],
      ['Adresse', client.adresse || '-', 'Quartier', client.neighborhood || '-'],
      ['Police', client.police || '-', 'Agence', client.agence || '-'],
      ['Type Tarif', client.type_tarif || client.tarif || '-', 'N° Compteur', client.num_compteur || '-'],
    ],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.3, fontSize: 8.5, cellPadding: 2.6, textColor: INK },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: SLATE, cellWidth: 26 },
      1: { cellWidth: (pageW - margin * 2) / 2 - 26 },
      2: { fontStyle: 'bold', textColor: SLATE, cellWidth: 26 },
      3: { cellWidth: (pageW - margin * 2) / 2 - 26 },
    },
  })
  return doc.lastAutoTable.finalY
}

function drawFooter(doc, pageW, pageH, margin) {
  const footerY = pageH - 14
  doc.setDrawColor(...BORDER)
  doc.setLineWidth(0.2)
  doc.line(margin, footerY, pageW - margin, footerY)

  doc.setFont('helvetica', 'italic')
  doc.setFontSize(7)
  doc.setTextColor(...SLATE)
  doc.text('Document généré automatiquement par SRM-RSK Energy Intelligence System', margin, footerY + 5)
  doc.text(`Date d'émission: ${new Date().toLocaleDateString('fr-FR')}`, pageW - margin, footerY + 5, { align: 'right' })
}

// ---------------------------------------------------------------------------
// VERSO — reproduction du modèle SRM (agences, centre de relation client,
// modes de paiement, caisses ouvertes)
// ---------------------------------------------------------------------------
const AGENCES_FR = [
  'Agence Principale - Agence grands comptes',
  'Agence O. Oujih',
  'Agence Médina',
  'Agence Saknia',
  'Agence El Wafa Souk Sebt',
  'Agence Mehdya Ksbah',
  'Agence Moulay Bousselham',
  'Agence Sidi Taibi',
]

const AGENCES_AR = [
  'الملحقة الرئيسية ـ ملحقة الحسابات الكبرى',
  'ملحقة أولاد أوجيه',
  'ملحقة المدينة',
  'ملحقة الساكنية',
  'ملحقة الوفاء سوق السبت',
  'ملحقة مهدية قصبة',
  'ملحقة مولاي بوسلهام',
  'ملحقة سيدي الطيبي',
]

function drawVerso(doc, { margin, pageW, pageH }) {
  doc.addPage()
  registerArabicFont(doc)
  let y = margin

  // ---------- Titre bilingue ----------
  setArabicFont(doc, 11.5, INK)
  doc.text(
    ar('الشركة الجهوية متعددة الخدمات الرباط ـ سلا ـ القنيطرة في خدمة زبنائها'),
    pageW - margin,
    y + 4,
    { align: 'right' }
  )
  setLatinFont(doc, 'normal', 10, INK)
  doc.text(
    'La Société Régionale Multiservices de Rabat - Salé - Kénitra au service de sa clientèle',
    margin,
    y + 11
  )
  y += 16

  // ---------- Table Agences (FR) | Centre relation client | Agences (AR) ----------
  const colAgencesW = (pageW - margin * 2) * 0.32
  const colCenterW = (pageW - margin * 2) * 0.36
  const colAgencesArW = (pageW - margin * 2) * 0.32

  // Colonne gauche : "Agence de Services" + liste
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: pageW - margin - colAgencesW },
    head: [['Agence de Services']],
    body: AGENCES_FR.map((a) => [a]),
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.3, fontSize: 8, cellPadding: 2.2, textColor: INK },
    headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', halign: 'center', fontSize: 8.5 },
    tableWidth: colAgencesW,
  })
  const leftFinalY = doc.lastAutoTable.finalY

  // Colonne droite : Arabe (dessinée manuellement pour garder l'alignement RTL)
  const rightX = pageW - margin
  const rightStartX = pageW - margin - colAgencesArW
  doc.setDrawColor(...BORDER)
  doc.setLineWidth(0.3)
  doc.setFillColor(...NAVY)
  const rowH = (leftFinalY - y) / (AGENCES_AR.length + 1)
  doc.rect(rightStartX, y, colAgencesArW, rowH, 'F')
  setArabicFont(doc, 8.5, WHITE)
  doc.text(ar('ملحقة الخدمات'), rightX - 2, y + rowH / 2 + 1.5, { align: 'right' })
  AGENCES_AR.forEach((a, i) => {
    const ry = y + rowH * (i + 1)
    doc.setDrawColor(...BORDER)
    doc.rect(rightStartX, ry, colAgencesArW, rowH, 'S')
    setArabicFont(doc, 7.8, INK)
    doc.text(ar(a), rightX - 2, ry + rowH / 2 + 1.2, { align: 'right' })
  })

  // Colonne centrale : téléphone + centre de relation client
  const centerX = rightStartX - colCenterW
  doc.setDrawColor(...BORDER)
  doc.rect(centerX, y, colCenterW, leftFinalY - y, 'S')
  // icône téléphone (cercle + trait simplifié)
  const iconCx = centerX + 14
  const iconCy = y + 12
  doc.setFillColor(...NAVY)
  doc.roundedRect(iconCx - 6, iconCy - 6, 12, 12, 2, 2, 'F')
  doc.setDrawColor(...WHITE)
  doc.setLineWidth(0.6)
  doc.line(iconCx - 2, iconCy - 2, iconCx + 2, iconCy + 2)

  setArabicFont(doc, 9, INK)
  doc.text(ar('مركز العلاقة مع الزبناء'), centerX + colCenterW - 4, y + 10, { align: 'right' })
  setLatinFont(doc, 'bold', 13, ACCENT)
  doc.text('080 1000 800', centerX + colCenterW / 2 + 8, y + 20, { align: 'center' })
  setLatinFont(doc, 'bold', 8, INK)
  doc.text('Centre de Relation Client', centerX + colCenterW / 2 + 8, y + 26, { align: 'center' })

  y = leftFinalY + 4

  // ---------- Bandeau économie d'énergie ----------
  setArabicFont(doc, 6.6, INK)
  doc.text(
    ar('باستعمالنا للمصابيح ذات الاستهلاك المنخفض. سنتمكن من إضاءة 10 مرات أطول. و من إقتصاد 80% من الطاقة مقارنة مع المصابيح المتوهجة'),
    pageW - margin,
    y + 3,
    { align: 'right' }
  )
  setLatinFont(doc, 'normal', 6.6, INK)
  doc.text(
    "En utilisant les lampes LBC, éclairez jusqu'à 10 fois plus longtemps et économisez 80% d'énergie par rapport aux lampes à incandescence.",
    margin,
    y + 8
  )
  y += 13
  doc.setDrawColor(...BORDER)
  doc.setLineWidth(0.3)
  doc.line(margin, y, pageW - margin, y)
  y += 5

  // ---------- Modes de paiement ----------
  const payLabelW = 26
  doc.setFillColor(...NAVY)
  doc.rect(margin, y, payLabelW, 14, 'F')
  setLatinFont(doc, 'bold', 8, WHITE)
  doc.text('Modes de\npaiement', margin + payLabelW / 2, y + 6, { align: 'center' })

  setLatinFont(doc, 'bold', 8.3, INK)
  doc.text(
    doc.splitTextToSize(
      'Points de ventes «Tasshilat» ou «Fawatir» - Internet - Guichets automatiques bancaires - ' +
      "L'encaisseur à son passage à votre domicile - Guichets des agences - Prélèvements bancaires - Dépôt de provision",
      pageW - margin * 2 - payLabelW - 4
    ),
    margin + payLabelW + 4,
    y + 4
  )
  y += 18

  setArabicFont(doc, 7.5, INK)
  doc.text(
    doc.splitTextToSize(
      ar('نقط البيع "تسهيلات" أو "فواتير" ـ الأنترنيت ـ الشبابيك الأوتوماتيكية البنكية ـ عند مرور القابض ـ شبابيك الملحقات ـ الاقتطاع البنكي ـ الأداء المسبق'),
      pageW - margin * 2 - payLabelW - 4
    ),
    pageW - margin,
    y - 12,
    { align: 'right' }
  )
  y += 4

  doc.setDrawColor(...BORDER)
  doc.line(margin, y, pageW - margin, y)
  y += 6

  // ---------- Caisses ouvertes ----------
  setLatinFont(doc, 'bold', 11, INK)
  doc.text('Caisses ouvertes', margin, y)
  setArabicFont(doc, 11, INK)
  doc.text(ar('الصناديق مفتوحة'), pageW - margin, y, { align: 'right' })
  y += 6

  const halfW = (pageW - margin * 2) / 2

  setLatinFont(doc, 'bold', 8, INK)
  doc.text('Horaire normal :', margin, y)
  setLatinFont(doc, 'normal', 8, INK)
  doc.text('Du Lundi au Vendredi de 8:10 à 15:30', margin + 3, y + 5)
  doc.text('Samedi de 8:30 à 11:45', margin + 3, y + 10)
  setLatinFont(doc, 'bold', 8, INK)
  doc.text('Horaire du ramadan :', margin, y + 16)
  setLatinFont(doc, 'normal', 8, INK)
  doc.text('Du Lundi au Vendredi de 9:10 à 14:00.', margin + 3, y + 21)
  doc.text('Samedi de 9:00 à 12:00', margin + 3, y + 26)

  setArabicFont(doc, 8, INK)
  doc.text(ar(':التوقيت العادي'), pageW - margin, y, { align: 'right' })
  doc.text(ar('من الإثنين إلى الجمعة من 8:10 إلى 15:30'), pageW - margin, y + 5, { align: 'right' })
  doc.text(ar('السبت من الساعة 8:30 إلى الساعة 11:45'), pageW - margin, y + 10, { align: 'right' })
  doc.text(ar(':توقيت رمضان'), pageW - margin, y + 16, { align: 'right' })
  doc.text(ar('من الإثنين إلى الجمعة من الساعة 9:10 إلى 14:00'), pageW - margin, y + 21, { align: 'right' })
  doc.text(ar('السبت من الساعة 9:00 إلى الساعة 12:00'), pageW - margin, y + 26, { align: 'right' })

  y += 32
  doc.setDrawColor(...BORDER)
  doc.line(margin, y, pageW - margin, y)
  y += 6

  // ---------- Ligne finale : site web + remarque ----------
  setLatinFont(doc, 'bold', 8, INK)
  doc.text('www.srm-rsk.ma', margin, y)
  setArabicFont(doc, 7.5, INK)
  doc.text(
    ar('في حالة وجود ملاحظات حول فاتورتكم المرجو الإتصال بملحقتكم أو زيارة موقعنا على الأنترنيت'),
    pageW - margin,
    y,
    { align: 'right' }
  )
}

// ---------------------------------------------------------------------------
// FACTURE
// ---------------------------------------------------------------------------
export async function generateFacturePDF(client, consommation) {
  const doc = new jsPDF()
  const logo = await loadLogo()

  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 14

  const dateStr0 = consommation.date_releve_courant || consommation.date_releve_precedent || ''
  const moisLabel = consommation.mois && consommation.annee
    ? `${String(consommation.mois).padStart(2, '0')}/${consommation.annee}`
    : dateStr0.slice(0, 7)

  const numero = consommation.numero_facture || consommation.id || client.client_id || client.id || 'XXXXXXX'

  if (logo) doc.addImage(logo, 'PNG', margin, margin + 1, 20, 20)
  let y = drawTopHeader(doc, { titre: 'Facture Electricité n°', numero, margin, pageW })
  y = doc.lastAutoTable.finalY + 6
  y = drawClientInfo(doc, client, margin, pageW, y) + 8

  drawSectionTitle(doc, { title: 'Détails de votre consommation', x: margin, y })
  y += 3

  const quantite = consommation.consommation
  const tarif = calculerTarification(
    client.type_tarif || client.tarif || '',
    quantite,
    consommation.date_releve_precedent,
    consommation.date_releve_courant
  )

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['N° Compteur', 'Coefficient', 'Puissance', 'Ancienne Date', 'Nouvelle Date', 'Ancien Index', 'Nouvel Index', 'Consommation Kwh']],
    body: [[
      client.num_compteur || '-',
      String(client.coefficient || consommation.coefficient || 1),
      client.puissance || '-',
      consommation.date_releve_precedent || '-',
      consommation.date_releve_courant || '-',
      consommation.index_precedent != null ? String(consommation.index_precedent) : '0',
      consommation.index_courant != null ? String(consommation.index_courant) : (consommation.code_releve || 'Estimation'),
      `${consommation.nb_jour != null ? consommation.nb_jour : '-'} jours - ${quantite}`,
    ]],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.3, fontSize: 7, cellPadding: 2.2, textColor: INK, halign: 'center', valign: 'middle' },
    headStyles: { fillColor: GREY_HEAD, textColor: INK, fontStyle: 'bold', fontSize: 6.6 },
  })

  y = doc.lastAutoTable.finalY + 8
  drawSectionTitle(doc, { title: 'Détails de votre facture', x: margin, y })
  y += 3

  const tvaMontant = parseFloat(((tarif.montant * tarif.tva) / 100).toFixed(2))
  const montantTTCligne = parseFloat((tarif.montant + tvaMontant).toFixed(2))

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Description', 'Quantité', 'Prix Unitaire HT', 'Montant HT', 'TVA Taux', 'TVA Montant', 'Montant TTC']],
    body: [
      [{ content: 'CONSOMMATION ELECTRICITE', colSpan: 7, styles: { fontStyle: 'bold', fillColor: GREY_BAND, halign: 'left' } }],
      [
        tarif.libelle || '-',
        String(quantite),
        tarif.prix_ttc ? tarif.prix_ttc.toFixed(5) : '-',
        formatMAD(tarif.montant).replace(' DH', ''),
        tarif.tva ? `${tarif.tva}%` : '-',
        tvaMontant.toFixed(2),
        montantTTCligne.toFixed(2),
      ],
      [
        { content: 'TOTAL CONSOMMATION', styles: { fontStyle: 'bold' } },
        { content: String(quantite), styles: { fontStyle: 'bold' } },
        '',
        { content: tarif.montant.toFixed(2), styles: { fontStyle: 'bold' } },
        { content: tarif.tva ? `${tarif.tva}%` : '-', styles: { fontStyle: 'bold' } },
        { content: tvaMontant.toFixed(2), styles: { fontStyle: 'bold' } },
        { content: montantTTCligne.toFixed(2), styles: { fontStyle: 'bold' } },
      ],
      ['LOCATION DU COMPTEUR', '1', '', '', '', '', '26.55'],
    ],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.3, fontSize: 7.5, cellPadding: 2.4, textColor: INK, halign: 'center' },
    headStyles: { fillColor: GREY_HEAD, textColor: INK, fontStyle: 'bold', fontSize: 6.8 },
    columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 46 } },
  })

  y = doc.lastAutoTable.finalY + 4

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: [[
      'Total général',
      formatMAD(tarif.montant).replace(' DH', ''),
      tvaMontant.toFixed(2),
      formatMAD(tarif.montant_final).replace(' DH', ' Dhs'),
    ]],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.4, fontSize: 10, cellPadding: 3, fontStyle: 'bold', textColor: INK, fillColor: TOTAL_BG },
    columnStyles: {
      0: { halign: 'left', cellWidth: (pageW - margin * 2) * 0.4 },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right', textColor: ACCENT, fontSize: 11 },
    },
  })

  drawFooter(doc, pageW, pageH, margin)
  drawVerso(doc, { margin, pageW, pageH })
  drawFooter(doc, pageW, pageH, margin)

  const filename = `Facture_${(client.nom || client.client_nom || 'client').replace(/\s+/g, '_')}_${moisLabel.replace('/', '-')}.pdf`
  doc.save(filename)
}

// ---------------------------------------------------------------------------
// PREVISION
// ---------------------------------------------------------------------------
export async function generatePredictionPDF(client, prediction) {
  const doc = new jsPDF()
  const logo = await loadLogo()

  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 14

  const moisLabel = prediction.date
    ? new Date(prediction.date.slice(0, 10)).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : ''

  if (logo) doc.addImage(logo, 'PNG', margin, margin + 1, 20, 20)
  let y = drawTopHeader(doc, { titre: 'Prévision de consommation', numero: moisLabel || 'N/A', margin, pageW })
  y = doc.lastAutoTable.finalY + 4

  doc.setFillColor(251, 191, 36)
  doc.roundedRect(margin, y, pageW - margin * 2, 6.5, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setTextColor(92, 64, 0)
  doc.text('DOCUMENT NON OFFICIEL — PRÉVISION UNIQUEMENT', pageW / 2, y + 4.4, { align: 'center' })
  y += 12

  y = drawClientInfo(doc, client, margin, pageW, y) + 8

  drawSectionTitle(doc, { title: 'Détail de la prévision', x: margin, y })
  y += 3

  const quantite = prediction.valeur
  const tarif = calculerTarification(client.type_tarif || client.tarif || '', quantite, null, null)
  const tvaMontant = parseFloat(((tarif.montant * tarif.tva) / 100).toFixed(2))
  const montantTTCligne = parseFloat((tarif.montant + tvaMontant).toFixed(2))

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Description', 'Quantité prévue', 'Prix Unitaire HT', 'Montant HT', 'TVA Taux', 'TVA Montant', 'Montant TTC estimé']],
    body: [
      [
        tarif.libelle || '-',
        quantite.toFixed(1),
        tarif.prix_ttc ? tarif.prix_ttc.toFixed(5) : '-',
        tarif.montant.toFixed(2),
        tarif.tva ? `${tarif.tva}%` : '-',
        tvaMontant.toFixed(2),
        montantTTCligne.toFixed(2),
      ],
      ['LOCATION DU COMPTEUR', '1', '', '', '', '', '26.55'],
    ],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.3, fontSize: 7.5, cellPadding: 2.4, textColor: INK, halign: 'center' },
    headStyles: { fillColor: GREY_HEAD, textColor: INK, fontStyle: 'bold', fontSize: 6.8 },
    columnStyles: { 0: { halign: 'left', fontStyle: 'bold', cellWidth: 46 } },
  })

  y = doc.lastAutoTable.finalY + 4

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: [[
      'Total estimé',
      tarif.montant.toFixed(2),
      tvaMontant.toFixed(2),
      formatMAD(tarif.montant_final).replace(' DH', ' Dhs'),
    ]],
    theme: 'grid',
    styles: { lineColor: BORDER, lineWidth: 0.4, fontSize: 10, cellPadding: 3, fontStyle: 'bold', textColor: INK, fillColor: TOTAL_BG },
    columnStyles: {
      0: { halign: 'left', cellWidth: (pageW - margin * 2) * 0.4 },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right', textColor: ACCENT, fontSize: 11 },
    },
  })

  y = doc.lastAutoTable.finalY + 8

  doc.setFillColor(254, 249, 195)
  doc.roundedRect(margin, y, pageW - margin * 2, 13, 2, 2, 'F')
  doc.setDrawColor(251, 191, 36)
  doc.setLineWidth(0.3)
  doc.roundedRect(margin, y, pageW - margin * 2, 13, 2, 2, 'S')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setTextColor(92, 64, 0)
  doc.text('Attention :', margin + 4, y + 5.5)
  doc.setFont('helvetica', 'normal')
  doc.text(
    [
      'Ce document présente une estimation basée sur un modèle de prévision. Les montants indiqués',
      'sont donnés à titre informatif et ne constituent pas une facture officielle.',
    ],
    margin + 21,
    y + 5.5
  )

  drawFooter(doc, pageW, pageH, margin)
  drawVerso(doc, { margin, pageW, pageH })
  drawFooter(doc, pageW, pageH, margin)

  const filename = `Prevision_${(client.nom || client.client_nom || 'client').replace(/\s+/g, '_')}_${moisLabel.replace(/\s+/g, '-')}.pdf`
  doc.save(filename)
}

function loadLogo() {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = '/logo.png'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
  })
}