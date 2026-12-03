<script setup>
import { ref, onMounted } from 'vue'
import { db } from '@/db'
import EmptyState from '@/components/EmptyState.vue'

const count = ref(0)
onMounted(async () => { count.value = await db.articles.count() })
</script>

<template>
  <EmptyState v-if="count === 0" title="Aucun article" text="Le catalogue d'articles arrive à l'étape 2." />
  <p v-else>{{ count }} élément(s) enregistré(s).</p>
</template>
