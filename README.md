# My Library

Catalogue personnel en français. Interface statique GitHub Pages et API Neon Functions, stockage privé dans PostgreSQL. Aucun inventaire ni clé dans ce dépôt. La clé d'accès est une valeur aléatoire individuelle, vérifiée côté serveur. Les mises à jour utilisent une révision pour éviter les écrasements simultanés. Les couvertures sont recherchées à la demande dans Open Library et peuvent ne pas correspondre exactement à l'édition. Le cache PWA ne contient que les fichiers statiques, pas les données privées. Les modifications nécessitent une connexion Internet.

Backend: `backend/index.mjs`, Node 24, dépendance pg. Le secret ACCESS_KEY_HASH et DATABASE_URL sont gérés côté Neon.
