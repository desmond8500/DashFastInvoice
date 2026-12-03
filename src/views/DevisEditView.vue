<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { db } from '@/db'
import { useLiveQuery } from '@/composables/useLiveQuery'
import { formatFCFA, formatDate } from '@/utils/format'
import {
  STATUTS, calculerTotaux, totalLigne, nouveauDevis, nouvelleLigne, enregistrerDevis, dupliquerDevis,
} from '@/utils/devis'
import PickerSheet from '@/components/PickerSheet.vue'
import ConfirmDelete from '@/components/ConfirmDelete.vue'
import { genererPdf, partagerFichier, telechargerFichier, nomFichier } from '@/utils/pdf'

const route = useRoute()
const router = useRouter()
const isNew = route.params.id === 'nouveau'

const devis = reactive(nouveauDevis())
const loaded = ref(isNew)
const dirty = ref(false)
const saving = ref(false)
const message = ref('')

const clients = useLiveQuery(() => db.clients.orderBy('nom').toArray())
const articles = useLiveQuery(() => db.articles.orderBy('designation').toArray())
const clientPicker = ref(false)
const articlePicker = ref(false)

const totaux = computed(() => calculerTotaux(devis))
const dateValidite = computed(() => {
  const d = new Date(devis.date)
  d.setDate(d.getDate() + (Number(devis.validiteJours) || 0))
  return d
})

onMounted(async () => {
  if (isNew) return
  const existing = await db.devis.get(Number(route.params.id))
  if (!existing) return router.replace('/devis')
  Object.assign(devis, existing)
  loaded.value = true
})

function touch() {
  dirty.value = true
}

function choisirClient(c) {
  devis.clientId = c.id
  devis.client = { nom: c.nom, telephone: c.telephone, email: c.email, adresse: c.adresse }
  clientPicker.value = false
  touch()
}

async function creerClient(nom) {
  const now = new Date().toISOString()
  const data = { nom: nom.trim(), telephone: '', email: '', adresse: '', createdAt: now, updatedAt: now }
  const id = await db.clients.add(data)
  choisirClient({ id, ...data })
}

function ajouterArticle(a) {
  devis.lignes.push(nouvelleLigne(a))
  articlePicker.value = false
  touch()
}

function ajouterLigneLibre() {
  devis.lignes.push(nouvelleLigne())
  articlePicker.value = false
  touch()
}

function supprimerLigne(i) {
  devis.lignes.splice(i, 1)
  touch()
}

function deplacer(i, delta) {
  const j = i + delta
  if (j < 0 || j >= devis.lignes.length) return
  const [l] = devis.lignes.splice(i, 1)
  devis.lignes.splice(j, 0, l)
  touch()
}

function flash(text) {
  message.value = text
  setTimeout(() => (message.value = ''), 2000)
}

async function save() {
  saving.value = true
  try {
    // Les lignes vides sont ignorées.
    devis.lignes = devis.lignes.filter((l) => l.designation.trim())
    const id = await enregistrerDevis(devis)
    dirty.value = false
    if (isNew) return router.replace(`/devis/${id}`)
    flash('Enregistré ✓')
  } finally {
    saving.value = false
  }
}

async function setStatut(key) {
  devis.statut = key
  if (!isNew) await save()
  else touch()
}

const pdfBusy = ref(false)

async function pdf(action) {
  pdfBusy.value = true
  try {
    if (dirty.value) await save()
    const blob = await genererPdf(devis)
    const filename = nomFichier(devis)
    if (action === 'share') {
      const res = await partagerFichier(blob, filename, `Devis ${devis.numero}`)
      if (res === 'downloaded') flash('PDF téléchargé')
    } else {
      telechargerFichier(blob, filename)
      flash('PDF téléchargé')
    }
  } catch (e) {
    console.error(e)
    flash('Erreur lors de la création du PDF')
  } finally {
    pdfBusy.value = false
  }
}

async function dupliquer() {
  if (dirty.value) await save()
  const id = await dupliquerDevis(devis.id)
  router.push(`/devis/${id}`)
}

async function supprimer() {
  await db.devis.delete(devis.id)
  router.replace('/devis')
}
</script>

<template>
  <form v-if="loaded" class="editor" @submit.prevent="save" @input="touch">
    <section class="card">
      <div class="editor-head">
        <div>
          <h2>{{ devis.numero || 'Nouveau devis' }}</h2>
          <small class="muted">Valable jusqu'au {{ formatDate(dateValidite) }}</small>
        </div>
      </div>
      <div class="chips" role="group" aria-label="Statut">
        <button v-for="(s, key) in STATUTS" :key="key" type="button" class="chip" :class="{ active: devis.statut === key }"
          @click="setStatut(key)">{{ s.label }}</button>
      </div>
      <div class="row form">
        <label>Date <input v-model="devis.date" type="date" required /></label>
        <label>Validité (jours) <input v-model.number="devis.validiteJours" type="number" inputmode="numeric" min="0" /></label>
      </div>
    </section>

    <section class="card form">
      <h2>Client</h2>
      <button type="button" class="list-item picker-btn" @click="clientPicker = true">
        <span class="list-main">
          <strong>{{ devis.client?.nom || 'Choisir un client' }}</strong>
          <small v-if="devis.client">{{ [devis.client.telephone, devis.client.email].filter(Boolean).join(' · ') || devis.client.adresse || '—' }}</small>
        </span>
        <span class="muted">›</span>
      </button>
      <label>Objet <input v-model="devis.objet" placeholder="Ex. Rénovation salle de bain" /></label>
    </section>

    <section class="card form">
      <h2>Lignes</h2>
      <p v-if="!devis.lignes.length" class="muted">Aucune ligne. Ajoutez un article du catalogue ou une ligne libre.</p>
      <div v-for="(l, i) in devis.lignes" :key="i" class="ligne">
        <div class="ligne-head">
          <input v-model="l.designation" class="ligne-designation" placeholder="Désignation" aria-label="Désignation" />
          <button type="button" class="icon-btn small" aria-label="Monter" :disabled="i === 0" @click="deplacer(i, -1)">↑</button>
          <button type="button" class="icon-btn small" aria-label="Descendre" :disabled="i === devis.lignes.length - 1" @click="deplacer(i, 1)">↓</button>
          <button type="button" class="icon-btn small danger-text" aria-label="Retirer la ligne" @click="supprimerLigne(i)">✕</button>
        </div>
        <div class="ligne-grid">
          <label>Qté <input v-model.number="l.quantite" type="number" inputmode="decimal" min="0" step="any" /></label>
          <label>Unité <input v-model="l.unite" /></label>
          <label>P.U. (FCFA) <input v-model.number="l.prixUnitaire" type="number" inputmode="numeric" min="0" step="1" /></label>
        </div>
        <div class="ligne-total">{{ formatFCFA(totalLigne(l)) }}</div>
      </div>
      <button type="button" class="btn secondary" @click="articlePicker = true">+ Ajouter une ligne</button>
    </section>

    <section class="card form">
      <h2>Total</h2>
      <div class="totaux">
        <span>Sous-total</span><span>{{ formatFCFA(totaux.sousTotal) }}</span>
      </div>
      <div class="remise">
        <label>Remise
          <input v-model.number="devis.remise.valeur" type="number" inputmode="decimal" min="0" step="any" />
        </label>
        <label>Type
          <select v-model="devis.remise.type">
            <option value="montant">FCFA</option>
            <option value="pourcent">%</option>
          </select>
        </label>
      </div>
      <div v-if="totaux.remise" class="totaux">
        <span>Remise</span><span>− {{ formatFCFA(totaux.remise) }}</span>
      </div>
      <div class="totaux grand-total">
        <span>Total à payer</span><span>{{ formatFCFA(totaux.total) }}</span>
      </div>
      <label>Notes <textarea v-model="devis.notes" rows="3" placeholder="Délais, conditions, acompte…" /></label>
    </section>

    <section v-if="!isNew" class="card form">
      <h2>PDF</h2>
      <div class="row">
        <button type="button" class="btn primary" :disabled="pdfBusy || !devis.lignes.length" @click="pdf('share')">Partager</button>
        <button type="button" class="btn secondary" :disabled="pdfBusy || !devis.lignes.length" @click="pdf('download')">Télécharger</button>
      </div>
      <p v-if="!devis.lignes.length" class="muted small">Ajoutez au moins une ligne pour générer le PDF.</p>
    </section>

    <section v-if="!isNew" class="card form">
      <button type="button" class="btn secondary" @click="dupliquer">Dupliquer ce devis</button>
      <ConfirmDelete @confirm="supprimer" />
    </section>

    <div class="savebar">
      <span class="muted small">{{ message || (dirty ? 'Modifications non enregistrées' : isNew ? '' : 'À jour') }}</span>
      <button type="submit" class="btn primary" :disabled="saving">{{ isNew ? 'Créer le devis' : 'Enregistrer' }}</button>
    </div>
  </form>

  <PickerSheet :open="clientPicker" title="Choisir un client" :items="clients" :fields="['nom', 'telephone', 'email']"
    placeholder="Rechercher ou créer" @close="clientPicker = false" @pick="choisirClient">
    <template #before="{ search }">
      <button v-if="search.trim()" type="button" class="btn secondary" @click="creerClient(search)">
        + Créer « {{ search.trim() }} »
      </button>
    </template>
    <template #default="{ item }">
      <span class="avatar" aria-hidden="true">{{ item.nom.charAt(0).toUpperCase() }}</span>
      <span class="list-main"><strong>{{ item.nom }}</strong><small>{{ item.telephone || item.email || '—' }}</small></span>
    </template>
  </PickerSheet>

  <PickerSheet :open="articlePicker" title="Ajouter une ligne" :items="articles" :fields="['designation', 'reference', 'description']"
    placeholder="Rechercher un article" @close="articlePicker = false" @pick="ajouterArticle">
    <template #before>
      <button type="button" class="btn secondary" @click="ajouterLigneLibre">+ Ligne libre</button>
    </template>
    <template #default="{ item }">
      <span class="list-main"><strong>{{ item.designation }}</strong><small>{{ item.reference || item.unite }}</small></span>
      <span class="amount">{{ formatFCFA(item.prixUnitaire) }}</span>
    </template>
  </PickerSheet>
</template>
