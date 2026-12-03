<script setup>
import { ref, onMounted } from 'vue'
import { db } from '@/db'
import EmptyState from '@/components/EmptyState.vue'

const count = ref(0)
onMounted(async () => { count.value = await db.devis.count() })
</script>

<template>
  <EmptyState v-if="count === 0" title="Aucun devis pour l'instant" text="La création des devis arrive à l'étape 3." />
  <p v-else>{{ count }} élément(s) enregistré(s).</p>
</template>
