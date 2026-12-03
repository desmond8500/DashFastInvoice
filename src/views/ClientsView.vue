<script setup>
import { ref, reactive, computed } from 'vue'
import { db } from '@/db'
import { useLiveQuery } from '@/composables/useLiveQuery'
import { matches } from '@/utils/search'
import EmptyState from '@/components/EmptyState.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import ListToolbar from '@/components/ListToolbar.vue'
import ConfirmDelete from '@/components/ConfirmDelete.vue'

const clients = useLiveQuery(() => db.clients.orderBy('nom').toArray())
const search = ref('')
const filtered = computed(() =>
  clients.value.filter((c) => matches(search.value, c.nom, c.telephone, c.email, c.adresse)),
)

const empty = () => ({ id: null, nom: '', telephone: '', email: '', adresse: '' })
const form = reactive(empty())
const open = ref(false)

function edit(client) {
  Object.assign(form, empty(), client)
  open.value = true
}

async function save() {
  const data = {
    nom: form.nom.trim(),
    telephone: form.telephone.trim(),
    email: form.email.trim(),
    adresse: form.adresse.trim(),
    updatedAt: new Date().toISOString(),
  }
  if (form.id) await db.clients.update(form.id, data)
  else await db.clients.add({ ...data, createdAt: data.updatedAt })
  open.value = false
}

async function remove() {
  await db.clients.delete(form.id)
  open.value = false
}
</script>

<template>
  <ListToolbar v-if="clients.length" v-model="search" placeholder="Rechercher un client" :count="filtered.length" />

  <EmptyState v-if="!clients.length" title="Aucun client" text="Ajoutez vos clients pour les retrouver dans vos devis." />
  <p v-else-if="!filtered.length" class="muted center">Aucun résultat.</p>

  <ul v-else class="list">
    <li v-for="c in filtered" :key="c.id">
      <button type="button" class="list-item" @click="edit(c)">
        <span class="avatar" aria-hidden="true">{{ c.nom.charAt(0).toUpperCase() }}</span>
        <span class="list-main">
          <strong>{{ c.nom }}</strong>
          <small>{{ [c.telephone, c.email].filter(Boolean).join(' · ') || c.adresse || '—' }}</small>
        </span>
      </button>
    </li>
  </ul>

  <button type="button" class="fab" aria-label="Ajouter un client" @click="edit({})">+</button>

  <BottomSheet :open="open" :title="form.id ? 'Modifier le client' : 'Nouveau client'" @close="open = false">
    <form class="form" @submit.prevent="save">
      <label>Nom ou raison sociale * <input v-model="form.nom" required autocomplete="off" /></label>
      <label>Téléphone <input v-model="form.telephone" type="tel" autocomplete="off" /></label>
      <label>E-mail <input v-model="form.email" type="email" autocomplete="off" /></label>
      <label>Adresse <textarea v-model="form.adresse" rows="2" /></label>
      <button type="submit" class="btn primary">Enregistrer</button>
      <ConfirmDelete v-if="form.id" @confirm="remove" />
    </form>
  </BottomSheet>
</template>
