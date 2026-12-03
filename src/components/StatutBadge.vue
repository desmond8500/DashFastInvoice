<script setup>
import { STATUTS } from '@/utils/devis'
defineProps({ statut: String })
</script>

<template>
  <span class="badge" :class="`badge-${STATUTS[statut]?.color || 'gray'}`">{{ STATUTS[statut]?.label || statut }}</span>
</template>
