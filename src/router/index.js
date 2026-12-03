import { createRouter, createWebHashHistory } from 'vue-router'

// Historique par hash : fonctionne sur tout hébergement statique et hors ligne.
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/devis' },
    { path: '/devis', name: 'devis', component: () => import('../views/DevisView.vue'), meta: { title: 'Devis' } },
    {
      path: '/devis/:id',
      name: 'devis-edit',
      component: () => import('../views/DevisEditView.vue'),
      meta: { title: 'Devis', back: '/devis', fullscreen: true },
    },
    { path: '/clients', name: 'clients', component: () => import('../views/ClientsView.vue'), meta: { title: 'Clients' } },
    { path: '/articles', name: 'articles', component: () => import('../views/ArticlesView.vue'), meta: { title: 'Articles' } },
    { path: '/reglages', name: 'reglages', component: () => import('../views/ReglagesView.vue'), meta: { title: 'Réglages' } },
    { path: '/:pathMatch(.*)*', redirect: '/devis' },
  ],
})

export default router
