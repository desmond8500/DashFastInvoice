<script setup>
import { ref, computed } from 'vue'
import { db } from '@/db'
import { useLiveQuery } from '@/composables/useLiveQuery'
import { matches } from '@/utils/search'
import { formatFCFA, formatDate } from '@/utils/format'
import { STATUTS } from '@/utils/devis'
import EmptyState from '@/components/EmptyState.vue'
import ListToolbar from '@/components/ListToolbar.vue'
import StatutBadge from '@/components/StatutBadge.vue'

const devis = useLiveQuery(() => db.devis.orderBy('createdAt').reverse().toArray())
const search = ref('')
const statut = ref('')

const filtered = computed(() =>
  devis.value.filter(
    (d) =>
      (!statut.value || d.statut === statut.value) &&
      matches(search.value, d.numero, d.client?.nom, d.objet),
  ),
)
const totalFiltre = computed(() => filtered.value.reduce((s, d) => s + (d.total || 0), 0))
</script>

<template>
  <template v-if="devis.length">
    <ListToolbar v-model="search" placeholder="N°, client ou objet" :count="filtered.length" />
    <div class="chips" role="group" aria-label="Filtrer par statut">
      <button type="button" class="chip" :class="{ active: !statut }" @click="statut = ''">Tous</button>
      <button v-for="(s, key) in STATUTS" :key="key" type="button" class="chip" :class="{ active: statut === key }"
        @click="statut = statut === key ? '' : key">{{ s.label }}</button>
    </div>
  </template>

  <EmptyState v-if="!devis.length" title="Aucun devis pour l'instant" text="Appuyez sur + pour créer votre premier devis." />
  <p v-else-if="!filtered.length" class="muted center">Aucun résultat.</p>

  <template v-else>
    <ul class="list">
      <li v-for="d in filtered" :key="d.id">
        <RouterLink :to="`/devis/${d.id}`" class="list-item">
          <span class="list-main">
            <strong>{{ d.client?.nom || 'Sans client' }}</strong>
            <small>{{ d.numero }} · {{ formatDate(d.date) }}<template v-if="d.objet"> · {{ d.objet }}</template></small>
          </span>
          <span class="list-side">
            <span class="amount">{{ formatFCFA(d.total) }}</span>
            <StatutBadge :statut="d.statut" />
          </span>
        </RouterLink>
      </li>
    </ul>
    <p class="muted center small">Total affiché : {{ formatFCFA(totalFiltre) }}</p>
  </template>

  <RouterLink to="/devis/nouveau" class="fab" aria-label="Nouveau devis">+</RouterLink>
</template>
