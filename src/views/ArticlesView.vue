<script setup>
import { ref, reactive, computed } from 'vue'
import { db } from '@/db'
import { useLiveQuery } from '@/composables/useLiveQuery'
import { matches } from '@/utils/search'
import { formatFCFA } from '@/utils/format'
import EmptyState from '@/components/EmptyState.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import ListToolbar from '@/components/ListToolbar.vue'
import ConfirmDelete from '@/components/ConfirmDelete.vue'

const UNITES = ['unité', 'forfait', 'heure', 'jour', 'm', 'm²', 'm³', 'kg', 'lot']

const articles = useLiveQuery(() => db.articles.orderBy('designation').toArray())
const search = ref('')
const filtered = computed(() =>
  articles.value.filter((a) => matches(search.value, a.designation, a.description, a.reference)),
)

const empty = () => ({ id: null, designation: '', reference: '', description: '', prixUnitaire: null, unite: 'unité' })
const form = reactive(empty())
const open = ref(false)

function edit(article) {
  Object.assign(form, empty(), article)
  open.value = true
}

async function save() {
  const data = {
    designation: form.designation.trim(),
    reference: form.reference.trim(),
    description: form.description.trim(),
    prixUnitaire: Math.max(0, Math.round(Number(form.prixUnitaire) || 0)),
    unite: form.unite,
    updatedAt: new Date().toISOString(),
  }
  if (form.id) await db.articles.update(form.id, data)
  else await db.articles.add({ ...data, createdAt: data.updatedAt })
  open.value = false
}

async function remove() {
  await db.articles.delete(form.id)
  open.value = false
}
</script>

<template>
  <ListToolbar v-if="articles.length" v-model="search" placeholder="Rechercher un article" :count="filtered.length" />

  <EmptyState v-if="!articles.length" title="Aucun article" text="Créez votre catalogue de produits et services pour remplir vos devis plus vite." />
  <p v-else-if="!filtered.length" class="muted center">Aucun résultat.</p>

  <ul v-else class="list">
    <li v-for="a in filtered" :key="a.id">
      <button type="button" class="list-item" @click="edit(a)">
        <span class="list-main">
          <strong>{{ a.designation }}</strong>
          <small>{{ [a.reference, a.description].filter(Boolean).join(' · ') || a.unite }}</small>
        </span>
        <span class="amount">{{ formatFCFA(a.prixUnitaire) }}<small> / {{ a.unite }}</small></span>
      </button>
    </li>
  </ul>

  <button type="button" class="fab" aria-label="Ajouter un article" @click="edit({})">+</button>

  <BottomSheet :open="open" :title="form.id ? 'Modifier l\'article' : 'Nouvel article'" @close="open = false">
    <form class="form" @submit.prevent="save">
      <label>Désignation * <input v-model="form.designation" required autocomplete="off" /></label>
      <div class="row">
        <label>Prix unitaire (FCFA) *
          <input v-model="form.prixUnitaire" type="number" inputmode="numeric" min="0" step="1" required />
        </label>
        <label>Unité
          <select v-model="form.unite">
            <option v-for="u in UNITES" :key="u" :value="u">{{ u }}</option>
          </select>
        </label>
      </div>
      <label>Référence <input v-model="form.reference" autocomplete="off" /></label>
      <label>Description <textarea v-model="form.description" rows="2" /></label>
      <button type="submit" class="btn primary">Enregistrer</button>
      <ConfirmDelete v-if="form.id" @confirm="remove" />
    </form>
  </BottomSheet>
</template>
