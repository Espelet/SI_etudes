# Stack technique du SI Études

État documenté le 9 septembre 2026, à partir du dépôt. Les versions indiquées sont
les branches déclarées dans les manifestes ou les versions des images Docker.
Les versions exactes des dépendances installées sont verrouillées dans
`package-lock.json` et `backend/uv.lock`.

## Vue d’ensemble

Le SI Études repose sur une application web React/TypeScript, une API
Python/FastAPI et une base PostgreSQL, exécutées dans des conteneurs Docker.

Le dépôt est un **monorepo** : frontend, backend, tests, scripts et documentation
sont réunis dans un même projet. Le backend est un **monolithe modulaire**, organisé
par domaines métier.

```mermaid
flowchart LR
    U[Navigateur — React / TypeScript] -->|HTTP / JSON| API[API — FastAPI / Uvicorn]
    U <-->|OpenID Connect| ID[Keycloak]
    API --> S[Services métier]
    S --> R[Repositories — SQLAlchemy]
    R -->|Psycopg| DB[(PostgreSQL)]
    PG[pgAdmin] --> DB
    S --> DOC[DOCX / PDF / CSV]
```

## Interface utilisateur — frontend

| Technologie | Version déclarée | Utilisation |
|---|---|---|
| React / React DOM | 19 | Composants et écrans : portefeuilles, fiches études, pointages, plans de charges… |
| TypeScript | 5.9 | Typage strict et détection d’erreurs avant exécution. |
| Vite | 7 | Serveur de développement, actualisation des modifications et compilation. |
| DSFR officiel (`@gouvfr/dsfr`) | 1.15.3 | Structure, identité de l’État, navigation et ressources locales Marianne ; présentation commune aux profils. |
| Material UI | 7 | Primitives interactives métier conservées (tableaux, formulaires, fenêtres, onglets), harmonisées par le thème DSFR du projet. |
| Emotion | 11 | Styles des composants Material UI. |
| React Router | 7 | Navigation entre pages et espaces des profils. |
| TanStack Query | 5 | Chargement des données API, cache et actualisation après modification. |
| TanStack Table | 8 | Outils de gestion de tableaux disponibles dans le projet. Les portefeuilles récents utilisent des tableaux Material UI avec filtrage et tri spécifiques. |
| React Hook Form | 7 | Gestion des formulaires. |
| Zod | 4 | Validation des données de formulaires. |
| @hookform/resolvers | 5 | Intégration des validateurs avec React Hook Form. |
| oidc-client-ts | 3 | Connexion du navigateur au fournisseur d’identité. |

Les cartes de chaleur et histogrammes sont réalisés avec les composants React,
les styles CSS et du SVG, sans bibliothèque graphique dédiée.

## Serveur applicatif — backend

| Technologie | Version ou contrainte déclarée | Utilisation |
|---|---|---|
| Python | 3.13 | Langage des traitements métier. |
| FastAPI | ≥ 0.115, < 1 | API HTTP : études, utilisateurs, pointages, planification, documents et exports. |
| Uvicorn | ≥ 0.34, < 1 | Serveur exécutant l’application FastAPI. |
| Pydantic | 2 | Validation et sérialisation des données échangées. |
| Pydantic Settings | 2 | Configuration depuis les variables d’environnement. |
| SQLAlchemy | 2.0 | Modèles persistants et accès à PostgreSQL. |
| Psycopg | 3 | Pilote de connexion à PostgreSQL. |
| Alembic | ≥ 1.14, < 2 | Migrations versionnées du schéma de base de données. |
| PyJWT avec cryptographie | 2 | Vérification des jetons d’authentification. |

### Organisation du code

```text
Route API → Service métier → Repository → PostgreSQL
```

- Les routes exposent les opérations HTTP et délèguent les traitements.
- Les services portent les règles métier : validation, autorisations, calculs de
  charge, circuits de décision et historique des changements.
- Les repositories assurent les accès aux données. Ils ne portent pas la logique métier.
- Les accès SQLAlchemy ne sont pas placés dans les routes.

SQLAlchemy est utilisé en mode synchrone. Les endpoints synchrones FastAPI sont
exécutés dans son pool de threads.

Les autorisations sont vérifiées côté backend. Masquer un bouton dans le frontend
ne constitue pas une protection suffisante.

## Données et authentification

| Composant | Version Docker | Utilisation |
|---|---|---|
| PostgreSQL | `postgres:17-bookworm` | Source de vérité pour les études, affectations, capacités, pointages, documents structurés et historiques. |
| Keycloak | `quay.io/keycloak/keycloak:26.7.3` | Fournisseur d’identité de l’environnement de développement, via OpenID Connect/OAuth 2.0. |
| pgAdmin | `dpage/pgadmin4:9.17` | Interface d’administration de PostgreSQL, connectée par le réseau Docker. |

Certaines données structurées d’historique sont stockées en **JSONB** dans PostgreSQL.
Les changements du schéma passent par des migrations Alembic.

Keycloak gère l’authentification. Les rôles et périmètres métier — site, section,
responsable de projet affecté — sont contrôlés par l’application. Le backend
vérifie les jetons et les autorisations nécessaires aux opérations.

## Documents et exports

| Technologie | Version ou contrainte déclarée | Utilisation |
|---|---|---|
| docxtpl | ≥ 0.20, < 1 | Génération de documents Word depuis des modèles. |
| python-docx | ≥ 1.2, < 2 | Manipulation des documents DOCX. |
| WeasyPrint | ≥ 66, < 70 | Génération des PDF. |
| CSV | Format ouvert | Export des données structurées. |

Les DOCX et PDF sont des représentations des données conservées dans PostgreSQL,
pas une deuxième source de vérité. Le rendu PDF s’appuie aussi sur des bibliothèques
système et des polices installées dans l’image backend, notamment Pango et DejaVu.

## Exécution et environnement de développement

- **Docker et Docker Compose** orchestrent PostgreSQL, backend, frontend et les
  services complémentaires.
- **Compose Watch** synchronise les fichiers concernés. Vite actualise le frontend ;
  les changements de code backend provoquent un redémarrage. Les changements de
  dépendances ou d’image nécessitent une reconstruction.
- **Node.js 22 et npm** gèrent l’environnement et les dépendances frontend.
- **uv**, copié depuis l’image `ghcr.io/astral-sh/uv:0.12.10`, gère l’environnement
  et les dépendances Python.
- Le **Makefile** et les scripts shell regroupent les commandes de démarrage,
  provisionnement et vérification.
- `package-lock.json` et `backend/uv.lock` verrouillent les versions des dépendances.
  Les images utilisent notamment `npm ci` et `uv sync --frozen` pour les installer.

### Conteneurs et communication

Le navigateur accède au frontend. En développement, Vite transmet les appels
`/api` au backend. Le backend communique avec PostgreSQL sur le réseau Docker.
pgAdmin utilise également ce réseau ; `localhost` dans son conteneur ne désigne
pas PostgreSQL.

Le backend applique les migrations Alembic au démarrage avant de lancer Uvicorn.
Les données PostgreSQL sont persistées dans un volume Docker.

### Fonctionnement hors ligne et limites

Le lancement hors ligne suppose que les images et leurs dépendances aient été
préparées au préalable. Les commandes de démarrage prévues à cet effet évitent
le téléchargement et la reconstruction automatiques.

La configuration actuelle est destinée au **développement** : elle utilise le
serveur Vite et Keycloak avec `start-dev`. Elle ne constitue pas à elle seule une
configuration de production durcie.

## Tests et qualité

| Outil | Vérification |
|---|---|
| Vitest 3.2 | Exécution des tests frontend. |
| Testing Library / jest-dom | Comportement observable et interactions des composants React. |
| jsdom 26 | Environnement DOM pour les tests de composants. |
| Playwright / Chromium | Parcours navigateur de bout en bout. |
| pytest | Tests unitaires et d’intégration backend. |
| pytest-asyncio | Prise en charge des tests asynchrones. |
| HTTPX / FastAPI TestClient | Tests des appels API. |
| PostgreSQL de test isolé | Validation des accès persistants, migrations et circuits métier. |
| TypeScript et mypy strict | Vérification du typage frontend et backend. |
| ESLint et Ruff | Analyse statique du code. |
| Prettier et Ruff format | Formatage. |
| GitLab CI | Configuration d’automatisation des vérifications présente dans le dépôt. |

Les tests d’intégration utilisent une base dédiée, distincte de la base de travail.
La présence d’un outil de test ne signifie pas que toutes ses suites sont relancées
à chaque modification : les comptes rendus de changements précisent les contrôles
réellement exécutés.

L’intégration DSFR et ses limites sont décrites dans [DESIGN_SYSTEM.md](front/DESIGN_SYSTEM.md).
