<script setup>
import { ref, computed, watch } from 'vue'
import { matches } from '@/utils/search'
import BottomSheet from './BottomSheet.vue'

// Liste de choix avec recherche, dans une feuille du bas.
const props = defineProps({
  open: Boolean,
  title: String,
  items: { type: Array, default: () => [] },
  fields: { type: Array, default: () => [] },
  placeholder: String,
})
const emit = defineEmits(['close', 'pick'])
const search = ref('')
watch(() => props.open, (o) => o && (search.value = ''))
const filtered = computed(() => props.items.filter((it) => matches(search.value, ...props.fields.map((f) => it[f]))))
</script>

<template>
  <BottomSheet :open="open" :title="title" @close="emit('close')">
    <div class="picker">
      <input v-model="search" type="search" :placeholder="placeholder" aria-label="Rechercher" />
      <slot name="before" :search="search" />
      <ul class="list">
        <li v-for="it in filtered" :key="it.id">
          <button type="button" class="list-item" @click="emit('pick', it)">
            <slot :item="it" />
          </button>
        </li>
      </ul>
      <p v-if="!filtered.length" class="muted center">Aucun résultat.</p>
    </div>
  </BottomSheet>
</template>
