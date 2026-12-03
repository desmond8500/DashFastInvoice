<script setup>
defineProps({ title: String, text: String })
</script>

<template>
  <section class="empty">
    <h2>{{ title }}</h2>
    <p>{{ text }}</p>
    <slot />
  </section>
</template>
