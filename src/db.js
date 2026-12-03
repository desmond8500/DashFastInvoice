import Dexie from 'dexie'

// Base locale (IndexedDB) : toutes les données restent sur l'appareil.
export const db = new Dexie('dashfastinvoice')

db.version(1).stores({
  clients: '++id, nom, createdAt',
  articles: '++id, designation, createdAt',
  devis: '++id, &numero, clientId, statut, date, createdAt',
  settings: 'key',
})

export async function getSetting(key, fallback = null) {
  const row = await db.settings.get(key)
  return row ? row.value : fallback
}

export function setSetting(key, value) {
  return db.settings.put({ key, value })
}

// Demande au navigateur de ne pas effacer les données en cas de manque d'espace.
export async function requestPersistentStorage() {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
