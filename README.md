# SI Études

## Démarrage hors ligne

Une première préparation avec Internet télécharge les images PostgreSQL, Keycloak
et pgAdmin et construit les images applicatives, dépendances comprises :

```sh
make prepare-offline
```

Ensuite, même sans Internet :

```sh
make up-offline
```

Sur une base neuve uniquement, initialiser ensuite le premier administrateur avec
`make bootstrap-dev-admin`. Cette opération n’est plus répétée à chaque démarrage.

Cette commande démarre l’environnement de développement avec l’identité Keycloak
locale et pgAdmin. `make up-dev-admin`, `make up-identity` et `make up` ne forcent
plus de reconstruction et interdisent le téléchargement d’images au démarrage.
Le backend lance directement les exécutables de son environnement Python intégré,
y compris les migrations ; aucune installation de dépendances au lancement.

Les images doivent rester disponibles dans Docker : après un nettoyage des images
ou sur une nouvelle machine, refaire `make prepare-offline` avec Internet. Cette
préparation sert aussi à intégrer des changements de code ou de dépendances dans
les images. Le démarrage hors ligne réutilise la dernière version construite.
Une configuration utilisant un fournisseur d’identité distant reste dépendante de
son accès ; `up-offline` utilise le Keycloak local. Le mode watch habituel conserve
ses règles de reconstruction lors des changements de fichiers de dépendances.

Socle technique du Batch 00 : une page d'accueil React interroge une API FastAPI,
qui vérifie sa connexion PostgreSQL. Aucune fonctionnalité métier n'est implémentée.

## Prérequis

Docker avec moteur accessible, Docker Compose 2.24.4 ou supérieur (surcharge `!reset`),
Make et curl. Aucun Node ou Python installé sur l'hôte n'est nécessaire avec Compose.
Les images et dépendances nécessitent un accès réseau lors de la première construction.

## Démarrage

```bash
cp .env.example .env
# Remplacer POSTGRES_PASSWORD dans .env avant le premier démarrage.
make up
make smoke
```

Accueil : http://localhost:5173 ; API : http://localhost:8000/api/v1/health ;
OpenAPI : http://localhost:8000/docs. Les ports peuvent être changés dans `.env`.
`make smoke` accepte BACKEND_PORT et FRONTEND_PORT dans l'environnement du shell.
PostgreSQL n'est pas publié sur l'hôte. Les ports web sont liés à localhost.

Le backend applique `alembic upgrade head` avant de démarrer. La première migration
ne crée aucune table métier. L'endpoint renvoie `{"status":"ok"}` avec HTTP 200
lorsque PostgreSQL répond et `{"status":"unavailable"}` avec HTTP 503 sinon.
La page distingue chargement, disponibilité et erreur de connexion.

`make down` arrête les services en conservant le volume PostgreSQL.
Les images contiennent le code : relancer `make up` après une modification.
Ce Compose et le serveur Vite sont destinés au développement.

## Développement avec un pilote central

Ce mode lance PostgreSQL, le backend, le frontend, Keycloak et initialise le compte
de démonstration `pilote.central` avec le profil applicatif `PILOTE_CENTRAL`.
Il est destiné à tester les écrans et droits d'administration ; il ne doit pas être
utilisé avec une base contenant des données partagées ou réelles.

```bash
cp .env.example .env
# Remplacer POSTGRES_PASSWORD dans .env.
make up-dev-admin
```

Dans cette configuration, le pilote central dispose du sélecteur `Tester le
profil`. Le rôle choisi s'applique aux contrôles de permissions de sa session,
sans modifier son compte Keycloak ni son profil en base. Le mécanisme n'est
actif que lorsque `ROLE_TESTING_ENABLED=true`, valeur fournie par la surcharge
Compose d'identité locale.

Ouvrez ensuite http://localhost:5173/administration et connectez-vous avec :

```text
identifiant : pilote.central
mot de passe : valeur DEV_CENTRAL_PASSWORD dans .local/identity.env
```

Les identifiants Keycloak d'administration sont également dans ce fichier. Il reste
ignoré par Git, avec le realm importé. Le service `bootstrap-dev-admin` est un
conteneur à exécution unique : il applique la migration, puis crée le premier pilote
central seulement si la base ne contient encore aucun utilisateur. S'il échoue parce
que des utilisateurs existent déjà, l'environnement est conservé et l'erreur est
visible avec :

```bash
make dev-admin-logs
```

Après un arrêt conservant les volumes, relancez `make up-identity` : aucun compte
n'est recréé et les données restent inchangées. Pour repartir de zéro, supprimez
explicitement les volumes Compose concernés avant de régénérer l'identité locale.

Pour arrêter l'environnement de développement avec identité :

```bash
make down-dev-admin
```

## Vérifications

Pour créer cinq études synthétiques affectées au pilote central local :

```bash
make seed-demo
```

Dans « Tester le profil », choisir Responsable de projet : le portefeuille
contient des études normale, en dépassement de charge, en retard, à estimer et
terminée, avec quatre pointages. La commande peut être répétée : elle conserve
les données existantes et n'ajoute pas de doublons. Elle exige le mode de test
activé et un pilote central déjà initialisé. Aucun mot de passe n'est créé.

```bash
make check
make smoke  # application de développement déjà démarrée
```

Cibles séparées : `test-backend`, `test-frontend`, `lint`, `typecheck`,
`format-check`, `build-frontend`, `check-migrations`, `test-e2e`.
Les tests PostgreSQL utilisent le projet Compose distinct `si-etudes-tests`, son
propre volume et la base `si_etudes_test`. Ils refusent une base sans suffixe `_test`.
Les migrations sont vérifiées par upgrade → downgrade → upgrade et `alembic check`.
Le test Playwright n'intercepte pas le réseau : il vérifie le vrai appel à l'API.
Pour arrêter les services de test en conservant leurs données :

```bash
docker compose -p si-etudes-tests -f docker-compose.yml -f docker-compose.test.yml down
```

## Exécution locale sans Docker

Installer Python 3.13, uv 0.12.10, Node 22.12+ dans la ligne 22 et PostgreSQL 17.
Créer une base locale et définir POSTGRES_HOST, POSTGRES_PORT, POSTGRES_USER,
POSTGRES_PASSWORD et POSTGRES_DB dans le shell. Puis :

```bash
cd backend
uv sync --frozen
uv run alembic upgrade head
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Dans un second terminal :

```bash
cd frontend
DSFR_ACCEPT_LICENSE=1 npm ci
npm run dev
```

Vite transmet `/api` à `http://localhost:8000` ; API_PROXY_TARGET permet de modifier
cette destination. VITE_API_BASE_URL vaut `/api/v1` par défaut. Les variables
VITE sont publiques, injectées au démarrage/build ; ne jamais y mettre de secret.
Le backend lit son environnement et, s'il existe, le `.env` du dossier courant.

Tests locaux backend : `uv run pytest`, `uv run ruff check .`,
`uv run ruff format --check .`, `uv run mypy` depuis `backend/`.
Sans RUN_INTEGRATION=1, les deux tests PostgreSQL sont explicitement ignorés.
Pour les exécuter, fournir une base dédiée suffixée `_test` et RUN_INTEGRATION=1.
Tests frontend : `npm test`, `npm run lint`, `npm run typecheck`,
`npm run format:check`, `npm run build` depuis `frontend/`.
Pour le navigateur : `npx playwright install --with-deps chromium`, puis
`npm run test:e2e` avec les trois services démarrés (E2E_BASE_URL configurable).

## CI et dépendances

`.gitlab-ci.yml` exécute les contrôles Python et frontend, puis Compose et Playwright.
Le job Compose nécessite un runner Docker configuré pour Docker-in-Docker privilégié,
avec partage de `/certs/client` et accès aux registres. Aucun runner n'est provisionné
par ce dépôt. Les mots de passe CI sont synthétiques et réservés aux bases éphémères.

`backend/uv.lock` et `package-lock.json` verrouillent les dépendances.
Les images sont fixées sur des lignes de versions, pas sur des digests : leurs
correctifs peuvent évoluer. Le workspace npm racine partage les dépendances entre frontend et tests E2E. Les raisons des dépendances sont consignées dans l'ADR.

## Références

- [Règles de développement](AGENTS.md) et [index de la documentation](docs/README.md)
- [Méthode de conception du front](docs/front/METHODE.md) et [dossier pilote central](docs/front/pilote-central/README.md)
- [CDCF](docs/CDCF.md) et [roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md), [données](docs/DATA_MODEL.md), [permissions](docs/PERMISSIONS.md)
- [ADR du socle](docs/adr/0001-socle-technique.md)
- [Recette Batch 00](docs/BATCH_00.md)
# Live development and database administration

Run `make watch-dev-admin` to start the development stack with Keycloak and
pgAdmin, bootstrap the administrator, and watch frontend/backend changes.
Keep that terminal open. The initial startup builds the images; subsequent source
edits synchronize without rebuilding. Vite refreshes the frontend, while backend
source and migration edits restart the backend and run pending Alembic migrations.
Dependency manifests, lockfiles and Dockerfile edits rebuild the affected image.
Environment or Compose configuration changes require restarting the stack.

For an existing running identity stack, start only the watcher:

```bash
docker compose -f docker-compose.yml -f docker-compose.identity.yml watch --no-up backend frontend
```

Without local Keycloak, use `make watch`. Start pgAdmin separately with
`make pgadmin`, then open http://localhost:5050 (override with `PGADMIN_PORT`).
Login with `PGADMIN_EMAIL` (default `admin@example.com`) and `PGADMIN_PASSWORD`
(default `pgadmin-dev-password`, at least six characters). This password is
independent from `POSTGRES_PASSWORD`. These values initialize pgAdmin on its
first startup; changing the environment does not reset an existing pgAdmin account.

In pgAdmin, choose **Register → Server**, use any display name and enter:

| Connection field | Value |
| --- | --- |
| Host | `postgres` |
| Port | `5432` |
| Maintenance database | Value of `POSTGRES_DB` in `.env` |
| Username | Value of `POSTGRES_USER` in `.env` |
| Password | Value of `POSTGRES_PASSWORD` in `.env` |

PostgreSQL stays inside the Docker network. pgAdmin is bound to localhost and
persists its settings in the separate `pgadmin_data` volume. Its `tools` profile
keeps it out of normal test-stack startup.

References: [Compose Watch](https://docs.docker.com/compose/how-tos/file-watch/)
and [pgAdmin container configuration](https://www.pgadmin.org/docs/pgadmin4/latest/container_deployment.html).

## Batch 05 : aide à l’affectation

Depuis l’administration ou le pilotage local, ouvrir **Aide à l’affectation**,
saisir les paramètres du besoin et comparer les responsables proposés. Le choix
d’un RP ouvre le formulaire complet **Créer une étude**, prérempli. Compléter
les informations et confirmer la création. Aucune étude préalable n’est nécessaire. **Préparer les données de test** ajoute deux RP fictifs sans changer le
profil de l’admin. Les règles et la recette figurent dans [BATCH_05](docs/BATCH_05.md).

La migration 0010 fusionne Chef de bureau d’études et Chef de section dans
Pilote local, en conservant les comptes et rattachements. Elle est appliquée au
démarrage du backend (`make up-dev-admin`). Pour adapter un ancien export
Keycloak local sans changer ses mots de passe : `python3 scripts/migrate-dev-roles.py`.

Le menu **Contrôle hebdomadaire** permet au pilote de consulter la semaine
précédente et de confirmer le contrôle de chaque RP. Les corrections ultérieures
font apparaître **À recontrôler**. La migration 0011 s’applique au démarrage du
backend (`make up-dev-admin`). Voir [les règles du batch 04](docs/BATCH_04.md).

Le profil **Chef de section** cumule le travail de RP et le pilotage limité à
sa section. Après `make up-dev-admin` (migration 0012), l’admin peut réattribuer
ce profil avec son site et sa section. Il conserve le menu **Mes études et
pointages** en plus des outils de pilotage.

Le batch 06 ajoute **Documents** : réservation d’un numéro, consultation par étude
et versions successives. Les types sont paramétrables par le pilote central.
La migration 0013 retire aussi l’accès **Équipe et capacités** au chef de section.
Voir [BATCH_06](docs/BATCH_06.md) pour la recette et les limites.

Correction documentaire (migration 0014) : RP et chef de section réservent et
gèrent les versions ; pilote local consulte les numéros de son site uniquement ;
pilote central sans accès aux réservations ni à leur historique détaillé.
L’auteur d’une réservation peut **Libérer** son numéro avec un motif. Le numéro
reste historisé, n’est pas réattribué et ne peut plus recevoir de version.

## Génération et validation documentaire — Batch 07

Voir [le parcours et la recette](docs/BATCH_07.md). Les modèles PDF/DOCX se trouvent
dans `backend/template`. Reconstruire le backend pour installer WeasyPrint, Pango
et les bibliothèques DOCX ; le démarrage applique la migration 0015.

## Pilotage central — Batch 09

ADMIN et PILOTE_CENTRAL sont désormais distincts. La migration 0016 convertit les
anciens comptes centraux en ADMIN pour préserver l’administration ; le rôle
PILOTE_CENTRAL peut ensuite être attribué aux comptes métier. `make up-dev-admin`
applique cette migration. Voir [droits et recette du batch 09](docs/BATCH_09.md).

## Simulation par site — Batch 10

ADMIN et PILOTE_CENTRAL comparent l’accueil d’un besoin par site au regard des
capacités par spécialité. Le plan de charges détaille les dépassements par site,
spécialité et mois pour préparer les échanges. Aucun outil de transfert ni scénario
persisté. Migration 0021 : suppression des anciens scénarios enregistrés.
Voir [le parcours et la recette](docs/BATCH_10.md).

## Batch 11 — Exports et audit

Dans Pilotage ou Plan de charges, exporter Études, Utilisateurs, Pointages ou une archive
ZIP avec sources et manifeste, sur tout le périmètre ou avec filtres. Le pilote central
conserve l’exclusion documentaire. Migrations 0022/0023 : droits d’export et normalisation
de la ventilation (déploiement coordonné). Voir [la recette](docs/BATCH_11.md).
`make audit-db` produit l’inventaire PostgreSQL en lecture seule via Docker ; le rapport
statique figure dans [l’audit de rationalisation](docs/backend/audit/RATIONALISATION.md).

## Profil Client — batch 12

Le [batch 12](docs/BATCH_12.md) prévoit le dépôt d’études par un Client et le suivi
externe de toutes les demandes de son organisme. Il est implémenté ; la recette et ses limites figurent dans la fiche de batch.
La [roadmap](docs/ROADMAP.md) place le Super Client en batch 13, les intégrations
en batch 14 et le durcissement en batch 15. Le [CDCF Client](docs/CDCF_PROFILS/07_CLIENT_CIBLE.md)
distingue les décisions confirmées des arbitrages restant à mener.

Pour essayer le Client en développement : appliquer la migration 0028, se connecter
en ADMIN, cliquer « Préparer les données de test », puis choisir le profil Client.
L’organisme fictif et une demande à orienter sont préparés sans modifier le compte
ADMIN. Revenir au profil pilote central et ouvrir la fiche depuis le portefeuille d’études. Les organismes
réels se gèrent dans Référentiels, les appartenances dans Utilisateurs. Le rattachement
explicite d’études existantes est proposé en bas de la page Utilisateurs.


## Super Client — batch 13

Après migration 0030, ADMIN peut choisir **Super Client** dans « Tester le profil ».
Le rôle consulte toutes les études externes non terminées, dispose d’un échéancier,
d’alertes, d’un export CSV et d’une revue imprimable. Il ne crée ni ne modifie les études.

Pour préparer les cinq organismes clients fictifs et redistribuer le jeu de travail :

```sh
docker compose -f docker-compose.yml -f docker-compose.identity.yml exec backend /app/.venv/bin/python -m app.seed_clients --attach-existing
```

Commande réservée au mode de test ; elle conserve planifications et charges. Les
comptes fictifs en base n’ajoutent pas d’identifiants de connexion Keycloak. Le test
ADMIN suffit pour parcourir le portail Client du premier organisme et la vue globale
Super Client. Voir [BATCH_13.md](docs/BATCH_13.md).

## Interface DSFR

L’[audit des composants frontend](docs/front/AUDIT_DSFR.md) recense les éléments
existants, leur équivalent DSFR, les règles applicables et les écarts à corriger.
L’[inventaire détaillé](docs/front/audit-dsfr/INVENTAIRE.md) couvre tous les fichiers TSX
et fournit un export CSV/JSON par occurrence.

Le frontend utilise les ressources officielles du Système de Design de l’État
(version 1.15.3), embarquées dans l’image Docker : aucune police ni feuille de style
ne dépend d’un CDN. Le thème commun couvre tous les profils et la revue imprimable.
Voir [l’intégration et la recette DSFR](docs/front/DESIGN_SYSTEM.md) pour le périmètre,
les composants et les limites de cette intégration.

La correction n°1 fournit les [composants communs et leurs contrats](docs/front/DSFR_COMPOSANTS.md)
utilisés par les premiers écrans migrés. L’inventaire d’audit reste la photographie
initiale ; le suivi des corrections en précise les évolutions.

En développement local, le client Keycloak autorise les retours exacts
`http://localhost:5173/auth/callback` et `http://127.0.0.1:5173/auth/callback`,
ainsi que la déconnexion vers la racine de ces deux origines. Le générateur
`init-dev-identity.py` ajoute ces alias locaux, sans joker. Modifier le fichier
JSON d’un realm déjà importé ne suffit pas : Keycloak conserve le client enregistré,
qui doit être mis à jour dans sa configuration d’administration. Ne pas supprimer
les volumes ni recréer les utilisateurs pour corriger une URL de retour.

## Maintenance du code

Voir [le guide de lecture](docs/CODE_MAINTENANCE.md) et [l’audit de maintenabilité](docs/AUDIT_MAINTENABILITE.md) pour les responsabilités des modules, les mesures et les limites de recette.
