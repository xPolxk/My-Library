# My Library · 1.1.0 GA

My Library est une bibliothèque personnelle en français. L’application consulte les livres de cet appareil pendant que la synchronisation vérifie les changements du compte. Elle reste utilisable hors connexion après la première ouverture.

## Essayer la version publique

Ce dossier contient les sources de la GA. La version historique du dépôt reste à la racine. Le service privé a sa propre adresse et son propre stockage. Les données de lecture et les sauvegardes de ses utilisateurs restent dans leur espace privé.

Depuis ce dossier, avec Node.js 24 et Bash, exécute `npm run build` puis `npm run dev` pour ouvrir un catalogue de démonstration temporaire. Pour conserver des données de test dans un navigateur, tu peux aussi créer la démo autonome en suivant la rubrique **Code et démo**.

La signature décorative de cette édition affiche « LIRE ». Pour héberger ta propre instance, fournis ton identifiant de projet dans `.openai/hosting.json`, les services de stockage et une identité vérifiée par l’hébergeur. La démo locale n’est pas un serveur de production. Les en-têtes d’identité doivent provenir exclusivement d’un service d’authentification de confiance.

## Version stable 1.1.0

- **Mes données → Voir les sauvegardes → Sauvegarde GA** donne accès à une copie figée du catalogue et du carnet synchronisés à la première visite de la GA. Le JSON conserve toutes les fiches, y compris les listes secondaires, les notes, les citations, les prêts et les écoutes. Le téléchargement ne modifie aucun livre. Le point 1.0 et les sauvegardes tournantes restent accessibles séparément.
- Les modifications restées hors connexion au moment de la copie et les achats ultérieurs nécessitent un nouvel export. Les fonds et les préférences sont gérés séparément. Le PIN reste local.
- Le connecteur privé peut répondre à « Quels sont mes trois derniers ajouts ? » et « Combien de livres ai-je terminés ? ». Il lit la dernière version synchronisée du compte. Il ne propose aucune opération de modification.
- Les derniers ajouts comprennent les acquisitions directes et les déplacements vers la bibliothèque. Ils sont classés par date parmi les 250 dernières actions enregistrées. Les livres retirés et les entrées sans date ne figurent pas dans cette liste.
- Les statistiques comptent les fiches possédées par statut, les personnes créditées, les favoris, les prêts en cours, les genres principaux, les pages consignées et les écoutes. La wishlist et les suggestions enregistrées suivent les mêmes règles de visibilité que l’interface. Les outils ne renvoient ni texte des notes ni identité des emprunteurs.

## Compatibilité

Une édition qui mentionne aussi un éditeur ou un autre contributeur peut désormais correspondre à une suggestion au seul nom de l’auteur principal. La bibliothèque a priorité dans les listes, la recherche et l’assistant. Ce rapprochement ne supprime aucune fiche. Les sauvegardes conservent les deux notices et la suggestion redevient visible si le dernier exemplaire possédé est retiré.

La version 1.0 reprend le catalogue, les réglages et les sauvegardes des versions précédentes. L’adresse de l’application et ses bases locales sont conservées. Aucune réinstallation ni importation manuelle n’est nécessaire sur un appareil déjà configuré.

## Sauvegarde 1.0

Lors du premier accès authentifié à la version 1.0, le serveur conserve une copie du catalogue synchronisé et du carnet dans ton espace privé. Ce point de restauration reste disponible indépendamment des 20 révisions automatiques. Une modification restée sur un appareil hors ligne à cet instant ne figure pas dans cette copie.

- Pour télécharger cette copie, ouvre **Mes données → Voir les sauvegardes → Sauvegarde 1.0 → Télécharger le JSON**. Ce téléchargement ne modifie aucun livre.
- Pour sauvegarder les changements effectués depuis la sortie de la 1.0, utilise **Mes données → Exporter ma sauvegarde**.
- **Restaurer** remplace le catalogue et le carnet après confirmation. Le fichier contient les informations personnelles enregistrées dans les fiches. Conserve-le à part du ZIP des sources. Les fichiers vidéo, les GIF et les photos de fond sont gérés séparément.

## Sur ton PC et ton téléphone

Utilise le même lien privé et le même compte sur tes deux appareils. La première ouverture sur un nouvel appareil nécessite Internet. Ensuite, le catalogue local s’affiche pendant la vérification des nouveautés.

- Sur téléphone, tire depuis le haut de la liste et relâche quand le message apparaît. Sur PC, appuie sur F5. La page conserve l’onglet, le filtre et la recherche et essaie de retrouver la position. Fermer un formulaire sans le valider peut perdre son contenu.
- Le bouton de déconnexion te ramène à l’accueil. L’ouverture d’un nouvel onglet reste distincte d’une actualisation. Si tu as activé un vrai PIN, il reste demandé lors du rechargement complet.
- Pour une animation qui était déjà sur le PC avant la RC7, ouvre **Mon ambiance → Fonds → Envoyer** sur le PC. Vérifie les deux vignettes avant de confirmer. Attends **Ambiance envoyée**. Sur le téléphone, ouvre le même espace et utilise **Récupérer** si nécessaire. Cette action reprend les deux fonds et les réglages du compte. Elle réactive la réception automatique.
- Pour envoyer ensuite les nouveaux fonds depuis un appareil, coche **Synchroniser mes fonds** sur celui-ci. Les animations actives sont transférées dans leur format original, avec leur visibilité et leur flou. Limite de 50 Mo par écran. En cas de problème de compatibilité vidéo, essaie un MP4 H.264 ou un GIF. Une préférence système de réduction des animations peut laisser l’image fixe.
- Les deux versions peuvent être différentes si elles ont été modifiées hors connexion. Pour les fonds, envoie depuis l’appareil qui a la bonne version avant de récupérer sur l’autre.

## Synchronisation et installation

- Le catalogue et les fonds ont chacun leur état de synchronisation. Après une minute sans interaction, la vérification périodique passe de 6 à 30 secondes si aucune modification ne reste à envoyer. Elle s’arrête quand l’onglet est masqué et reprend dès son retour.
- Un envoi interrompu vérifie les blocs déjà enregistrés avant de reprendre. À la réception, les blocs validés peuvent rester temporairement dans le navigateur jusqu’à la fin du transfert, si l’espace disponible le permet. Les deux anciens fonds sont conservés jusqu’à la validation des nouveaux.
- **Mes données → Installation** vérifie les icônes, le fichier d’installation, la disponibilité hors connexion de l’application et la présence d’une copie locale du catalogue. Ce contrôle ne garantit pas que le navigateur proposera l’installation.
- Les couvertures en ligne restent facultatives. Si la connexion revient pendant que la liste est visible, les images manquantes sont redemandées. Les images déjà présentes restent en place.
- Les commandes de synchronisation sont espacées sur téléphone. Avec un texte agrandi, les boutons peuvent se placer l’un sous l’autre.

## Récupération du catalogue

**Mes données** indique la dernière vérification des livres. Le panneau **Fonds** indique séparément l’état des transferts de l’ambiance. Une modification locale peut être annulée tant que la copie courante correspond encore à cette modification. Les fiches modifiées indépendamment sont réunies. En cas de conflit, utilise **Comparer les fiches** quand une version commune est disponible. Les doublons ambigus, les remplacements complets et les versions trop anciennes peuvent demander un choix global.

Dans **Mes données → Voir les sauvegardes**, la copie locale mensuelle se renouvelle à la première ouverture admissible du mois. Elle complète les 12 copies précédentes du navigateur et les 20 révisions conservées côté serveur. Exporte régulièrement un JSON sur un autre support. Ce fichier contient notamment tes notes, citations, écoutes et prêts. Il ne contient pas les fonds, le PIN ni l’intégralité du cache de couvertures. Garde tes médias originaux.

## Code et démo

Depuis ce dossier, avec Node.js 24 et Bash, lance les commandes suivantes. Le serveur local utilise des exemples fictifs.

```sh
npm run build
node scripts/validate-artifact.mjs
npm test
npm run bench
npm run dev
```

Pour produire une démo HTML autonome sans connexion au compte, lance `node scripts/build.mjs My-Library-1.1.0-GA.html`.

Le serveur de démonstration utilise une identité fictive, une base SQLite en mémoire et des fichiers temporaires en mémoire. Utilise-le exclusivement pour les tests locaux. Pour produire une autre copie HTML autonome, lance `node scripts/build.mjs Ma-demo.html`. Les scripts de construction utilisent les modules natifs de Node.js.

- `src/startup.js`, `cache.js`, `shelf.js` et `sync-loop.js` gèrent la lecture locale, la copie IndexedDB my-library-beta8 et les révisions. Les brouillons en attente sont conservés.
- `src/resume.js` gère le geste mobile et la reprise de l’onglet. `src/reconcile.js` et `recovery.js` gèrent la comparaison, l’annulation et les sauvegardes.
- `src/catalog-data.js` charge les catalogues séparément. `identity.js` et `scoring.js` partagent les mêmes fonctions entre la page, le calcul des suggestions et le connecteur.
- `src/preferences.js`, `motion-wall.js`, `wall-format.js`, `wall-parts.js` et `wall-transfer.js` préparent et vérifient les deux écrans. Les images et les animations reçues sont enregistrées ensemble dans IndexedDB après vérification.
- `worker/media.js` stocke les blocs binaires de 3 Mo maximum dans un espace privé par propriétaire. Les blocs identiques sont réutilisés. La révision de l’ambiance change après validation des fichiers. Les blocs remplacés ou partiellement envoyés peuvent rester stockés. Désactiver les envois ne supprime pas les fichiers déjà transmis.
- `worker/handler.js` conserve les données structurées dans DB. Le serveur requiert l’identité vérifiée de l’hébergeur et le stockage objet BUCKET. La configuration de l’archive omet l’identifiant du projet en ligne. Les migrations précédentes restent intactes.

## Portée des tests

Les tests de transfert utilisent deux clients simulés, une base temporaire et un stockage en mémoire. Le test de 50 Mo vérifie les octets transmis. Il simule le décodage vidéo.

Le test GA reproduit une saisie hors connexion, sa réception sur un autre appareil après reconnexion, puis un ajout dans le sens inverse. Il vérifie aussi les lectures du connecteur et la restauration des sauvegardes. Une base temporaire sert aux essais de restauration.

La commande `npm run bench` mesure la recherche, la génération des recommandations et les opérations locales du serveur avec 450 fiches fictives et 3 000 suggestions. Les temps ne couvrent ni le réseau ni le rendu du navigateur. Les performances sur téléphone dépendent de l’appareil.
