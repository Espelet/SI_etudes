# Présentation DSFR du SI Études

## Vérification des composants

L’[audit DSFR du frontend](AUDIT_DSFR.md) complète ce document : inventaire des
53 fichiers TSX et de leurs éléments, correspondances avec les composants
DSFR, règles détaillées, écarts établis et critères de recette. Voir également
l’[index par fichier et primitive](audit-dsfr/INVENTAIRE.md).
L’harmonisation décrite ci-dessous ne vaut pas conformité de tous les widgets.

## Périmètre intégré

Le DSFR officiel 1.15.3 fournit la marque République Française, les polices
Marianne/Spectral, les styles et le favicon. Les ressources sont compilées et
servies avec l’application ; aucune ressource visuelle n’exige Internet à
l’utilisation. Une première installation des dépendances ou construction d’image
nécessite le registre npm ou un cache déjà alimenté.

- Structure partagée pour l’accueil, la connexion, les espaces métier, le retour
  OIDC et les pages introuvables : en-tête, accès rapide au contenu, pied de page.
- Navigation commune avec destination active, liens internes React Router,
  ouverture/repli sur mobile et commandes accessibles au clavier.
- Accueil en grille DSFR avec bloc de connexion et état du service.
- Thème partagé entre ADMIN, pilotes, chef de section, RP, Client et Super Client :
  Marianne, bleu France, titres, boutons, champs et libellés, sélecteurs, états
  de focus/erreur/désactivation, onglets, tableaux, badges, alertes et fenêtres.
- Tableaux contrastés, en-têtes identifiables et alternance des lignes. Les menus
  de filtre/tri, tris cumulés, sélections, pagination et colonnes par profil restent
  ceux des composants métier communs.
- Graphiques et simulation harmonisés ; le gradient métier de la carte de chaleur
  est conservé avec ses pourcentages et sa légende.
- Revue Super Client : même typographie, palette cohérente, impression dédiée
  conservée sans l’en-tête de navigation ni le pied de page du site.

## Organisation des fichiers

| Fichier | Responsabilité |
|---|---|
| `frontend/src/main.tsx` | Chargement du CSS officiel, CSS applicatif et favicon local |
| `frontend/src/design-system/SiteFrame.tsx` | Structure et identité partagées |
| `frontend/src/design-system/WorkspaceNavigation.tsx` | Navigation responsive paramétrable |
| `frontend/src/design-system/dsfr.css` | Disposition applicative et adaptation mobile |
| `frontend/src/app/theme.ts` | Présentation des composants métier MUI |
| `frontend/src/app/router.tsx` | Application de la structure à toutes les routes |
| `frontend/src/admin/{AdminLayout,LocalWorkspace,ClientWorkspace}.tsx` | Navigation commune selon les permissions déjà existantes |
| `frontend/src/pages/HomePage.tsx` | Accueil DSFR |
| `frontend/src/admin/review/reviewPrint.css` | Revue imprimée |
| `frontend/package.json`, `package-lock.json`, `frontend/Dockerfile` | Version et installation reproductible du DSFR |

Les valeurs du thème MUI reproduisent la palette claire du DSFR. Elles restent
centralisées : ne pas créer un thème différent par profil. Les nouveaux éléments
structurels doivent réutiliser les composants DSFR communs. Les modules métier
continuent à porter leurs interactions et à recevoir uniquement leurs données
autorisées par le backend.

Le runtime JavaScript DSFR n’est pas chargé : React gère les composants interactifs
utilisés ici. Aucun service de mesure d’audience DSFR ni appel externe n’est activé.

## Installation et lancement

```sh
# Construction : dépendances et ressources embarquées une seule fois dans l’image.
docker compose build frontend
# Utilisation avec le fournisseur d’identité de développement existant.
docker compose -f docker-compose.yml -f docker-compose.identity.yml up -d --no-deps --wait frontend
```

Hors Docker, l’installation documentée par le fournisseur utilise
`DSFR_ACCEPT_LICENSE=1 npm ci` pour cette intégration du SI Études. Les conditions
et fichiers de licence du paquet officiel restent conservés.

## Recette

- Vérifier l’accueil, la connexion et la navigation à 1280 px puis 390 px.
- Au clavier, le premier lien permet d’atteindre le contenu ; les commandes
  actives disposent d’un focus visible.
- Ouvrir un formulaire Client et central : libellés au-dessus des champs,
  sélecteurs, dates, champs requis et validation toujours utilisables.
- Filtrer/trier le portefeuille, ouvrir une fiche et consulter le plan de charges.
- Vérifier les sélecteurs de profils, le pointage RP et les fenêtres d’administration.
- Préparer une revue Super Client, filtrer et imprimer en PDF : résumé et tableau
  sans éléments de navigation, conservation des annexes à la demande.
- Contrôler l’absence de requêtes externes pour scripts, styles, polices et images.

Contrôles : typage, lint, compilation, 81 tests frontend et parcours Chromium
(`dsfr.spec.ts`, `portfolio-filters.spec.ts`, `super-client.spec.ts`,
`administration.spec.ts`, `client.spec.ts`, `project-workspace.spec.ts`,
`site-assignment.spec.ts`) : sept parcours validés. Les tests historiques
d’administration et de simulation ont été actualisés pour respecter les filtres
indépendants et la navigation actuelle ; la simulation prépare ses deux spécialités
sans dépendre des autres tests.
Le test DSFR contrôle aussi le contenu principal unique, le lien d’évitement,
la police, la navigation active et l’absence de débordement du formulaire mobile.

## Limites explicites

L’intégration est hybride : structure et ressources DSFR officielles, widgets
métier MUI harmonisés. Elle n’atteste ni d’une conformité DSFR intégrale ni d’un
audit d’accessibilité RGAA. Le thème sombre n’est pas proposé. Les tableaux denses
restent défilables horizontalement sur petits écrans. Les mentions légales et la
déclaration d’accessibilité de la future production ne sont pas inventées pour le POC.
La taille du bundle JavaScript garde l’avertissement Vite déjà présent (> 500 ko).
Aucun schéma, jeu de données ou droit backend n’est modifié par cette intégration.

## Références officielles

- [Prise en main et installation](https://www.systeme-de-design.gouv.fr/version-courante/fr/premiers-pas/vous-etes-developpeur/prise-en-main)
- [Code de l’en-tête](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/en-tete/code-de-l-en-tete)
- [Documentation DSFR](https://www.systeme-de-design.gouv.fr/version-courante/fr)
