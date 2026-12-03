import { getSetting } from '@/db'
import { calculerTotaux, totalLigne } from './devis'
import { nombreEnLettres } from './nombreEnLettres'

// Les polices standard du PDF ne connaissent pas l'espace fine insécable : on la remplace.
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const num = (v) => nf.format(Number(v) || 0).replace(/[  ]/g, ' ')
const fcfa = (v) => `${num(Math.round(Number(v) || 0))} FCFA`
const date = (v) => new Date(v).toLocaleDateString('fr-FR')
const clean = (s) => String(s ?? '').replace(/[  ]/g, ' ').replace(/[−]/g, '-')

const INK = [27, 31, 36]
const MUTED = [95, 107, 122]
const LINE = [205, 210, 218]
const FILL = [242, 244, 247]

function imageFormat(dataUrl) {
  return /^data:image\/png/.test(dataUrl) ? 'PNG' : 'JPEG'
}

function imageSize(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = () => resolve(null)
    img.src = dataUrl
  })
}

export function nomFichier(devis) {
  const client = clean(devis.client?.nom || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${devis.numero}${client ? '-' + client : ''}.pdf`
}

// Construit le PDF A4 neutre d'un devis et renvoie un Blob.
export async function genererPdf(devis) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const ent = await getSetting('entreprise', {})
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 15
  doc.setProperties({ title: `Devis ${devis.numero}`, creator: 'DashFastInvoice' })
  doc.setTextColor(...INK)

  // En-tête : entreprise à gauche
  let y = M
  let xText = M
  if (ent.logo) {
    const size = await imageSize(ent.logo)
    if (size) {
      const ratio = size.w / size.h
      const w = Math.min(45, ratio * 22)
      doc.addImage(ent.logo, imageFormat(ent.logo), M, y, w, w / ratio)
      xText = M + w + 5
    }
  }
  doc.setFont('helvetica', 'bold').setFontSize(13)
  doc.text(clean(ent.nom || 'Mon entreprise'), xText, y + 5)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...MUTED)
  const lignesEnt = [ent.adresse, ent.telephone, ent.email].filter(Boolean).map(clean)
  const entText = doc.splitTextToSize(lignesEnt.join('\n'), 85)
  doc.text(entText, xText, y + 10.5)
  const yEntBottom = Math.max(y + 22, y + 10.5 + entText.length * 4)

  // En-tête : bloc devis à droite
  doc.setTextColor(...INK).setFont('helvetica', 'bold').setFontSize(22)
  doc.text('DEVIS', W - M, y + 7, { align: 'right' })
  doc.setFontSize(10).setFont('helvetica', 'normal')
  const validite = new Date(devis.date)
  validite.setDate(validite.getDate() + (Number(devis.validiteJours) || 0))
  const meta = [
    ['N°', devis.numero],
    ['Date', date(devis.date)],
    ['Valable jusqu\'au', date(validite)],
  ]
  meta.forEach(([k, v], i) => {
    const yy = y + 14 + i * 5
    doc.setTextColor(...MUTED).text(k, W - M - 32, yy, { align: 'right' })
    doc.setTextColor(...INK).text(clean(v), W - M, yy, { align: 'right' })
  })

  y = Math.max(yEntBottom, y + 30) + 6

  // Destinataire
  const boxX = W / 2
  const boxW = W - M - boxX
  const c = devis.client || {}
  const clientLines = doc.splitTextToSize([c.adresse, c.telephone, c.email].filter(Boolean).map(clean).join('\n'), boxW - 8)
  const boxH = 13 + clientLines.length * 4.2
  doc.setDrawColor(...LINE).setFillColor(...FILL).roundedRect(boxX, y, boxW, boxH, 2, 2, 'FD')
  doc.setFontSize(8).setTextColor(...MUTED).text('DESTINATAIRE', boxX + 4, y + 5)
  doc.setFontSize(11).setFont('helvetica', 'bold').setTextColor(...INK).text(clean(c.nom || '-'), boxX + 4, y + 10.5)
  doc.setFontSize(9).setFont('helvetica', 'normal').setTextColor(...MUTED).text(clientLines, boxX + 4, y + 15)

  if (devis.objet) {
    doc.setFontSize(10).setTextColor(...MUTED).text('Objet :', M, y + 5)
    doc.setTextColor(...INK).setFont('helvetica', 'bold')
    doc.text(doc.splitTextToSize(clean(devis.objet), boxX - M - 6), M, y + 10.5)
    doc.setFont('helvetica', 'normal')
  }
  y += boxH + 8

  // Lignes
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M, bottom: 20 },
    head: [['Désignation', 'Qté', 'Unité', 'Prix unitaire', 'Montant']],
    body: devis.lignes.map((l) => [
      clean(l.designation) + (l.description ? `\n${clean(l.description)}` : ''),
      num(l.quantite),
      clean(l.unite),
      fcfa(l.prixUnitaire),
      fcfa(totalLigne(l)),
    ]),
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 9.5, textColor: INK, cellPadding: { top: 2.6, bottom: 2.6, left: 2, right: 2 }, valign: 'top' },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { halign: 'right', cellWidth: 14 },
      2: { cellWidth: 18 },
      3: { halign: 'right', cellWidth: 32 },
      4: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index >= 3) data.cell.styles.halign = 'right'
      if (data.section === 'head' && data.column.index === 1) data.cell.styles.halign = 'right'
    },
    willDrawCell: (data) => {
      if (data.section === 'body') {
        doc.setDrawColor(...LINE).setLineWidth(0.2)
        doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height)
      }
    },
  })
  y = doc.lastAutoTable.finalY + 6

  // Totaux
  const { sousTotal, remise, total } = calculerTotaux(devis)
  const rows = [['Sous-total', fcfa(sousTotal)]]
  if (remise) {
    const label = devis.remise?.type === 'pourcent' ? `Remise (${num(devis.remise.valeur)} %)` : 'Remise'
    rows.push([label, `- ${fcfa(remise)}`])
  }
  const needed = rows.length * 6 + 30
  if (y + needed > H - 20) {
    doc.addPage()
    y = M
  }
  const tx = W - M - 80
  doc.setFontSize(10)
  rows.forEach(([k, v]) => {
    doc.setTextColor(...MUTED).text(k, tx, y)
    doc.setTextColor(...INK).text(v, W - M, y, { align: 'right' })
    y += 6
  })
  doc.setFillColor(...INK).rect(tx - 3, y - 4, W - M - tx + 3, 10, 'F')
  doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(11)
  doc.text('TOTAL', tx, y + 2.6)
  doc.text(fcfa(total), W - M - 2, y + 2.6, { align: 'right' })
  y += 14

  doc.setFont('helvetica', 'italic').setFontSize(9).setTextColor(...MUTED)
  const lettres = `Arrêté le présent devis à la somme de ${nombreEnLettres(total)} francs CFA.`
  const lettresLines = doc.splitTextToSize(lettres, W - 2 * M)
  doc.text(lettresLines, M, y)
  y += lettresLines.length * 4.5 + 4
  doc.setFont('helvetica', 'normal')

  if (devis.notes) {
    const notes = doc.splitTextToSize(clean(devis.notes), W - 2 * M)
    if (y + notes.length * 4.5 + 8 > H - 20) {
      doc.addPage()
      y = M
    }
    doc.setFontSize(9).setTextColor(...MUTED).text('Notes', M, y)
    doc.setTextColor(...INK).text(notes, M, y + 5)
    y += notes.length * 4.5 + 10
  }

  // Signature client
  if (y + 28 > H - 20) {
    doc.addPage()
    y = M
  }
  doc.setFontSize(9).setTextColor(...MUTED)
  doc.text('Bon pour accord (date, nom et signature)', W - M - 70, y + 2)
  doc.setDrawColor(...LINE).rect(W - M - 70, y + 4, 70, 22)

  // Pied de page sur chaque page
  const pages = doc.getNumberOfPages()
  const mentions = ent.mentions ? doc.splitTextToSize(clean(ent.mentions), W - 2 * M - 20) : []
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFontSize(7.5).setTextColor(...MUTED)
    if (mentions.length) doc.text(mentions, W / 2, H - 12, { align: 'center' })
    doc.text(`${i} / ${pages}`, W - M, H - 8, { align: 'right' })
  }

  return doc.output('blob')
}

// Partage via le menu natif quand c'est possible, sinon téléchargement.
export async function partagerFichier(blob, filename, title) {
  const file = new File([blob], filename, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled'
    }
  }
  telechargerFichier(blob, filename)
  return 'downloaded'
}

export function telechargerFichier(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
