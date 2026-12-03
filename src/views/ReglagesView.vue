<script setup>
import { reactive, ref, onMounted } from 'vue'
import { getSetting, setSetting } from '@/db'
import { APP_VERSION, BUILD_DATE } from '@/version'
import { formatDate } from '@/utils/format'
import { exporterDonnees, importerDonnees, nomSauvegarde } from '@/utils/backup'
import { partagerFichier, telechargerFichier } from '@/utils/pdf'

// Informations de l'entreprise : elles servent d'en-tête aux devis PDF.
const entreprise = reactive({ nom: '', telephone: '', email: '', adresse: '', mentions: '', logo: '' })
const saved = ref(false)
const persisted = ref(null)
const backupMsg = ref('')
const importFile = ref(null)
const importArmed = ref(false)

onMounted(async () => {
  Object.assign(entreprise, await getSetting('entreprise', {}))
  persisted.value = navigator.storage?.persisted ? await navigator.storage.persisted() : null
})

async function save() {
  await setSetting('entreprise', { ...entreprise })
  saved.value = true
  setTimeout(() => (saved.value = false), 2000)
}

// Redimensionne le logo (400 px max) pour garder la base et les PDF légers.
function chargerLogo(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  const img = new Image()
  img.onload = () => {
    const scale = Math.min(1, 400 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    entreprise.logo = canvas.toDataURL('image/png')
    URL.revokeObjectURL(img.src)
    save()
  }
  img.src = URL.createObjectURL(file)
}

function retirerLogo() {
  entreprise.logo = ''
  save()
}

async function exporter(action) {
  const blob = await exporterDonnees()
  if (action === 'share') {
    const res = await partagerFichier(blob, nomSauvegarde(), 'Sauvegarde DashFastInvoice')
    backupMsg.value = res === 'shared' ? 'Sauvegarde partagée.' : res === 'downloaded' ? 'Sauvegarde téléchargée.' : ''
  } else {
    telechargerFichier(blob, nomSauvegarde())
    backupMsg.value = 'Sauvegarde téléchargée.'
  }
}

function choisirImport(e) {
  importFile.value = e.target.files?.[0] || null
  e.target.value = ''
  importArmed.value = !!importFile.value
  backupMsg.value = ''
}

async function confirmerImport() {
  try {
    const c = await importerDonnees(importFile.value)
    backupMsg.value = `Restauré : ${c.devis} devis, ${c.clients} clients, ${c.articles} articles.`
    Object.assign(entreprise, { nom: '', telephone: '', email: '', adresse: '', mentions: '', logo: '' }, await getSetting('entreprise', {}))
  } catch (err) {
    backupMsg.value = err.message
  } finally {
    importArmed.value = false
    importFile.value = null
  }
}
</script>

<template>
  <form class="card form" @submit.prevent="save">
    <h2>Mon entreprise</h2>
    <div class="logo-field">
      <img v-if="entreprise.logo" :src="entreprise.logo" alt="Logo" class="logo-preview" />
      <div class="logo-actions">
        <label class="btn secondary file-btn">
          {{ entreprise.logo ? 'Changer le logo' : 'Ajouter un logo' }}
          <input type="file" accept="image/*" @change="chargerLogo" />
        </label>
        <button v-if="entreprise.logo" type="button" class="btn danger" @click="retirerLogo">Retirer</button>
      </div>
    </div>
    <label>Nom <input v-model.trim="entreprise.nom" autocomplete="organization" /></label>
    <label>Téléphone <input v-model.trim="entreprise.telephone" type="tel" autocomplete="tel" /></label>
    <label>E-mail <input v-model.trim="entreprise.email" type="email" autocomplete="email" /></label>
    <label>Adresse <textarea v-model.trim="entreprise.adresse" rows="2" /></label>
    <label>Mentions en bas de devis <textarea v-model.trim="entreprise.mentions" rows="2" placeholder="NINEA, RC, conditions de paiement…" /></label>
    <button type="submit" class="btn primary">{{ saved ? 'Enregistré ✓' : 'Enregistrer' }}</button>
  </form>

  <section class="card form">
    <h2>Sauvegarde</h2>
    <p class="muted small">Vos données ne quittent jamais cet appareil. Exportez-les régulièrement pour pouvoir les restaurer ou les transférer sur un autre appareil.</p>
    <div class="row">
      <button type="button" class="btn primary" @click="exporter('share')">Partager</button>
      <button type="button" class="btn secondary" @click="exporter('download')">Télécharger</button>
    </div>
    <label v-if="!importArmed" class="btn secondary file-btn">
      Restaurer une sauvegarde
      <input type="file" accept="application/json,.json" @change="choisirImport" />
    </label>
    <template v-else>
      <p class="danger-text small">Toutes les données actuelles seront remplacées par « {{ importFile.name }} ».</p>
      <div class="row">
        <button type="button" class="btn danger" @click="confirmerImport">Remplacer</button>
        <button type="button" class="btn secondary" @click="importArmed = false">Annuler</button>
      </div>
    </template>
    <p v-if="backupMsg" class="small">{{ backupMsg }}</p>
  </section>

  <section class="card about">
    <h2>À propos</h2>
    <p>Version <strong>{{ APP_VERSION }}</strong> · build du {{ formatDate(BUILD_DATE) }}</p>
    <p>Données stockées uniquement sur cet appareil<span v-if="persisted === true"> (stockage protégé)</span>.</p>
  </section>
</template>
