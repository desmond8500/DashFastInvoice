<script setup>
import { ref } from 'vue'
// Suppression en deux appuis, sans boîte de dialogue du navigateur.
const emit = defineEmits(['confirm'])
const armed = ref(false)
let timer
function click() {
  if (armed.value) {
    clearTimeout(timer)
    armed.value = false
    emit('confirm')
  } else {
    armed.value = true
    timer = setTimeout(() => (armed.value = false), 3000)
  }
}
</script>

<template>
  <button type="button" class="btn danger" @click="click">
    {{ armed ? 'Appuyer encore pour supprimer' : 'Supprimer' }}
  </button>
</template>
