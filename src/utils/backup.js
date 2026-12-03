import { db } from '@/db'
import { APP_VERSION } from '@/version'

const TABLES = ['clients', 'articles', 'devis', 'settings']

export async function exporterDonnees() {
  const data = {}
  for (const t of TABLES) data[t] = await db.table(t).toArray()
  const payload = { app: 'dashfastinvoice', version: APP_VERSION, exportedAt: new Date().toISOString(), data }
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
}

export function nomSauvegarde() {
  return `dashfastinvoice-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
}

// Remplace toutes les données locales par celles du fichier.
export async function importerDonnees(file) {
  let payload
  try {
    payload = JSON.parse(await file.text())
  } catch {
    throw new Error('Fichier illisible : ce n\'est pas une sauvegarde JSON valide.')
  }
  if (payload?.app !== 'dashfastinvoice' || typeof payload.data !== 'object') {
    throw new Error('Ce fichier n\'est pas une sauvegarde DashFastInvoice.')
  }
  const counts = {}
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      const rows = Array.isArray(payload.data[t]) ? payload.data[t] : []
      await db.table(t).clear()
      await db.table(t).bulkAdd(rows)
      counts[t] = rows.length
    }
  })
  return counts
}
