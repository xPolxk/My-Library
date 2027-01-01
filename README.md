# My Library

**[Version 1.2.3](releases/1.2.3/)** · [Instructions de lancement](releases/1.2.3/README.md#code-et-démo) · [Version 1.1.0 GA](releases/1.1.0-GA/)

La version 1.2.3 ajoute la gestion des mangas par série et par édition, la recherche pendant la saisie et l’agrandissement des couvertures. Les sources publiques utilisent des données de démonstration. Pour lancer la version actuelle, ouvre le dossier `releases/1.2.3`.

## Version historique à la racine

Catalogue personnel en français. Interface statique GitHub Pages et API Neon Functions, stockage privé dans PostgreSQL. Aucun inventaire ni clé dans ce dépôt. La clé d'accès est une valeur aléatoire individuelle, vérifiée côté serveur. Les mises à jour utilisent une révision pour éviter les écrasements simultanés. Les couvertures sont recherchées à la demande dans Open Library et peuvent ne pas correspondre exactement à l'édition. Le cache PWA ne contient que les fichiers statiques, pas les données privées. Les modifications nécessitent une connexion Internet.

Backend: `backend/index.mjs`, Node 24, dépendance pg. Le secret ACCESS_KEY_HASH et DATABASE_URL sont gérés côté Neon.
