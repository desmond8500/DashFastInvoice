<script setup>
import { reactive, ref, onMounted } from 'vue'
import { getSetting, setSetting } from '@/db'
import { APP_VERSION, BUILD_DATE } from '@/version'
import { formatDate } from '@/utils/format'

// Informations de l'entreprise : elles serviront d'en-tête aux devis PDF.
const entreprise = reactive({ nom: '', telephone: '', email: '', adresse: '', mentions: '' })
const saved = ref(false)
const persisted = ref(null)

onMounted(async () => {
  Object.assign(entreprise, await getSetting('entreprise', {}))
  persisted.value = navigator.storage?.persisted ? await navigator.storage.persisted() : null
})

async function save() {
  await setSetting('entreprise', { ...entreprise })
  saved.value = true
  setTimeout(() => (saved.value = false), 2000)
}
</script>

<template>
  <form class="card form" @submit.prevent="save">
    <h2>Mon entreprise</h2>
    <label>Nom <input v-model.trim="entreprise.nom" autocomplete="organization" /></label>
    <label>Téléphone <input v-model.trim="entreprise.telephone" type="tel" autocomplete="tel" /></label>
    <label>E-mail <input v-model.trim="entreprise.email" type="email" autocomplete="email" /></label>
    <label>Adresse <textarea v-model.trim="entreprise.adresse" rows="2" /></label>
    <label>Mentions en bas de devis <textarea v-model.trim="entreprise.mentions" rows="2" placeholder="NINEA, RC, conditions de paiement…" /></label>
    <button type="submit" class="btn primary">{{ saved ? 'Enregistré ✓' : 'Enregistrer' }}</button>
  </form>

  <section class="card about">
    <h2>À propos</h2>
    <p>Version <strong>{{ APP_VERSION }}</strong> · build du {{ formatDate(BUILD_DATE) }}</p>
    <p>Données stockées uniquement sur cet appareil<span v-if="persisted === true"> (stockage protégé)</span>.</p>
  </section>
</template>
