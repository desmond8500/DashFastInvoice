import { db } from '@/db'

export const STATUTS = {
  brouillon: { label: 'Brouillon', color: 'gray' },
  envoye: { label: 'Envoyé', color: 'blue' },
  accepte: { label: 'Accepté', color: 'green' },
  refuse: { label: 'Refusé', color: 'red' },
}

export function round(n) {
  return Math.round(Number(n) || 0)
}

export function totalLigne(ligne) {
  return round((Number(ligne.quantite) || 0) * (Number(ligne.prixUnitaire) || 0))
}

// Totaux sans TVA : sous-total des lignes, remise en montant ou en pourcentage.
export function calculerTotaux(devis) {
  const sousTotal = (devis.lignes || []).reduce((s, l) => s + totalLigne(l), 0)
  const r = devis.remise || {}
  let remise = r.type === 'pourcent' ? round((sousTotal * (Number(r.valeur) || 0)) / 100) : round(r.valeur)
  remise = Math.min(Math.max(remise, 0), sousTotal)
  return { sousTotal, remise, total: sousTotal - remise }
}

// Numéro suivant : DEV-2026-0001, compteur remis à zéro chaque année.
export async function prochainNumero(date = new Date()) {
  const annee = new Date(date).getFullYear()
  const prefix = `DEV-${annee}-`
  const existants = await db.devis.where('numero').startsWith(prefix).toArray()
  const max = existants.reduce((m, d) => Math.max(m, parseInt(d.numero.slice(prefix.length), 10) || 0), 0)
  return `${prefix}${String(max + 1).padStart(4, '0')}`
}

export function nouveauDevis() {
  return {
    id: null,
    numero: '',
    date: new Date().toISOString().slice(0, 10),
    validiteJours: 30,
    clientId: null,
    client: null,
    objet: '',
    lignes: [],
    remise: { type: 'montant', valeur: 0 },
    notes: '',
    statut: 'brouillon',
  }
}

export function nouvelleLigne(article = null) {
  return {
    articleId: article?.id ?? null,
    designation: article?.designation ?? '',
    description: article?.description ?? '',
    quantite: 1,
    unite: article?.unite ?? 'unité',
    prixUnitaire: article?.prixUnitaire ?? 0,
  }
}

// Enregistre un devis (création ou mise à jour) et renvoie son id.
export async function enregistrerDevis(devis) {
  const now = new Date().toISOString()
  const { sousTotal, remise, total } = calculerTotaux(devis)
  const data = JSON.parse(JSON.stringify({ ...devis, sousTotal, montantRemise: remise, total, updatedAt: now }))
  delete data.id
  return db.transaction('rw', db.devis, async () => {
    if (devis.id) {
      await db.devis.update(devis.id, data)
      return devis.id
    }
    data.numero = await prochainNumero(data.date)
    data.createdAt = now
    return db.devis.add(data)
  })
}

export async function dupliquerDevis(id) {
  const source = await db.devis.get(id)
  const copie = {
    ...source,
    id: null,
    numero: '',
    date: new Date().toISOString().slice(0, 10),
    statut: 'brouillon',
  }
  delete copie.createdAt
  return enregistrerDevis(copie)
}
