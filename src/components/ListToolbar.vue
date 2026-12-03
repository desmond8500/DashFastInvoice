<script setup>
const search = defineModel({ type: String, default: '' })
defineProps({ placeholder: String, count: Number })
</script>

<template>
  <div class="toolbar">
    <input v-model="search" type="search" :placeholder="placeholder" aria-label="Rechercher" />
    <span v-if="count !== undefined" class="count">{{ count }}</span>
  </div>
</template>
