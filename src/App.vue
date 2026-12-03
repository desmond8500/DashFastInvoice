<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import NavIcon from './components/NavIcon.vue'

const route = useRoute()
const title = computed(() => route.meta.title || 'DashFastInvoice')
const fullscreen = computed(() => !!route.meta.fullscreen)

const tabs = [
  { to: '/devis', label: 'Devis', icon: 'devis' },
  { to: '/clients', label: 'Clients', icon: 'clients' },
  { to: '/articles', label: 'Articles', icon: 'articles' },
  { to: '/reglages', label: 'Réglages', icon: 'reglages' },
]
</script>

<template>
  <div class="shell" :class="{ fullscreen }">
    <header class="topbar">
      <RouterLink v-if="route.meta.back" :to="route.meta.back" class="back" aria-label="Retour">‹</RouterLink>
      <div>
        <span class="brand">DashFastInvoice</span>
        <h1>{{ title }}</h1>
      </div>
    </header>

    <main class="content">
      <RouterView :key="route.fullPath" />
    </main>

    <nav v-if="!fullscreen" class="tabbar" aria-label="Navigation principale">
      <RouterLink v-for="tab in tabs" :key="tab.to" :to="tab.to" class="tab">
        <NavIcon :name="tab.icon" />
        <span>{{ tab.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>
