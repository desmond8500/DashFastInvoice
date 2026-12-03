# DashFastInvoice

Application Vue 3 (PWA) pour créer des devis saisis manuellement, stockés uniquement sur l'appareil (IndexedDB). Montants en FCFA, sans TVA.

## Développement

```sh
npm install
npm run dev
```

## Builds versionnés

La version vient de `package.json` et s'affiche dans **Réglages > À propos**.

```sh
npm run release:patch   # 0.1.0 -> 0.1.1, puis build
npm run release:minor   # 0.1.0 -> 0.2.0, puis build
```

À chaque push sur `main`, GitHub Actions construit l'app, publie une release `vX.Y.Z` avec l'archive `dashfastinvoice-vX.Y.Z.zip` (si cette version n'existe pas encore) et déploie la PWA sur GitHub Pages.

## Feuille de route

1. Socle : Vue 3, PWA hors ligne, stockage local ✅
2. Clients et articles (CRUD) ✅
3. Devis (CRUD, numérotation, remise, statut, duplication) ✅
4. PDF neutre, partage, sauvegarde/restauration JSON ✅
