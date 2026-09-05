# Batch 00 — Socle technique

## Statut
Implémentation réalisée sur `feat/00-foundation`. **Recette finale en attente de
l'accès Docker** : le batch n'est pas déclaré terminé. Aucun Batch 01 commencé.
Plan et création des références absentes validés par l'utilisateur avant modification.

## Réalisations
- FastAPI, configuration Pydantic Settings, SQLAlchemy 2 et Psycopg 3.
- Chaîne router → service → repository → PostgreSQL pour GET /api/v1/health.
- Révision Alembic 0001 sans table métier ; upgrade, downgrade et détection de dérive.
- Accueil React/TypeScript strict, Material UI, TanStack Query, routing et proxy Vite.
- Environnements, Dockerfiles, Compose, Makefile, règles Git et GitLab CI.
- Références techniques manquantes rédigées depuis le plan validé.
- Aucune fonctionnalité métier, table métier ou authentification factice.

## Recette exécutée le 5 septembre 2026

| Critère | Résultat |
|---|---|
| PostgreSQL démarre | Validé localement, PostgreSQL 17.11 temporaire |
| Backend démarre | Validé, Uvicorn et cycle de vie FastAPI |
| Frontend démarre | Validé, Vite sur localhost |
| GET /api/v1/health retourne 200 | Validé avec PostgreSQL réel |
| Frontend appelle l'API | Validé par curl via proxy puis Playwright sans interception |
| Backend pytest | 9 réussis, aucun ignoré avec RUN_INTEGRATION=1 |
| Frontend Vitest | 5 réussis |
| Playwright Chromium | 1 réussi, titre visible et connexion confirmée |
| Ruff lint et format | Validés, 20 fichiers Python |
| mypy strict | Validé, 20 fichiers Python |
| ESLint | Validé |
| Prettier | Validé |
| TypeScript et build Vite | Validés |
| Alembic | Upgrade → downgrade → upgrade et check réussis sur si_etudes_test |
| Absence de tables métier | Vérifiée ; seule alembic_version existe |
| Installation verrouillée | uv sync --frozen --offline et npm ci réussis |
| Compose, configuration | Configurations développement et test validées par config --quiet |
| Compose, construction et démarrage | **Non validés : accès au socket Docker refusé** |
| GitLab CI distante | Fichier fourni ; aucun pipeline distant exécuté |

## Environnement et limites
Le compte tristan ne peut pas accéder à /var/run/docker.sock. La tentative hors
sandbox conserve le refus système ; sudo -n exige un mot de passe. Ce blocage ne
résulte pas d'un rejet de la revue automatique d'approbation.

Pour avancer sur les autres critères, Node 22.23.2, PostgreSQL 17.11 et Chromium
Playwright ont été préparés dans /tmp. Les bibliothèques et polices nécessaires ont
été extraites dans /tmp, sans installation système. Les tests locaux ne constituent
pas une preuve de fonctionnement des images Docker. Les serveurs temporaires ont
été arrêtés après la recette. Leurs fichiers ne font pas partie du dépôt.

Deux avertissements de dépréciation sont émis par Starlette/TestClient (compatibilité
httpx et alias AnyIO), sans échec des tests. npm a également signalé la dépréciation
d'ESLint 9 et de whatwg-encoding transitif ; l'audit npm de l'installation ne signale
aucune vulnérabilité. Ces avertissements ne sont pas masqués.

Le job GitLab Compose exige un runner Docker-in-Docker configuré avec les droits
et certificats nécessaires. Les images suivent des lignes de versions, sans digest.
Le serveur Vite et Compose fournis sont destinés au développement.

## Écarts au plan initial
Un workspace npm racine et un unique package-lock.json permettent la résolution
partagée de Playwright depuis e2e/. Le verrouillage n'est donc pas dans frontend/.
Une surcharge docker-compose.test.yml isole le volume et la base des tests.
Aucune de ces adaptations n'ajoute de fonctionnalité métier.

## Étape restante
Rendre Docker accessible au compte d'exécution, puis suivre le README pour créer
.env avec un mot de passe local et lancer :

```bash
make up
make check
make smoke
```

Mettre à jour ce compte rendu uniquement après exécution effective dans Compose.
Ne pas commencer le batch suivant.

## Fichiers créés
Les documents initiaux docs/CDCF.md et docs/ROADMAP.md ont été conservés sans
modification. Le dépôt n'avait aucun commit ; ils restent donc également non suivis.
Aucun commit, push ou changement de configuration Git globale n'a été effectué.

```text
.dockerignore
.editorconfig
.env.example
.gitattributes
.gitignore
.gitlab-ci.yml
AGENTS.md
Makefile
README.md
backend/.dockerignore
backend/Dockerfile
backend/alembic.ini
backend/alembic/env.py
backend/alembic/script.py.mako
backend/alembic/versions/0001_initial_baseline.py
backend/app/__init__.py
backend/app/core/__init__.py
backend/app/core/config.py
backend/app/db/__init__.py
backend/app/db/base.py
backend/app/db/session.py
backend/app/main.py
backend/app/modules/__init__.py
backend/app/modules/administration/.gitkeep
backend/app/modules/assignments/.gitkeep
backend/app/modules/capacities/.gitkeep
backend/app/modules/documents/.gitkeep
backend/app/modules/exports/.gitkeep
backend/app/modules/health/__init__.py
backend/app/modules/health/repository.py
backend/app/modules/health/router.py
backend/app/modules/health/schemas.py
backend/app/modules/health/service.py
backend/app/modules/indicators/.gitkeep
backend/app/modules/planning/.gitkeep
backend/app/modules/sites/.gitkeep
backend/app/modules/studies/.gitkeep
backend/app/modules/time_entries/.gitkeep
backend/app/modules/users/.gitkeep
backend/app/modules/vehicle_parks/.gitkeep
backend/app/modules/workflows/.gitkeep
backend/app/modules/workshop/.gitkeep
backend/pyproject.toml
backend/tests/conftest.py
backend/tests/integration/test_database.py
backend/tests/integration/test_migrations.py
backend/tests/test_config.py
backend/tests/test_health.py
backend/uv.lock
docker-compose.test.yml
docker-compose.yml
docs/ARCHITECTURE.md
docs/BATCH_00.md
docs/DATA_MODEL.md
docs/PERMISSIONS.md
docs/adr/0001-socle-technique.md
e2e/health.spec.ts
frontend/.dockerignore
frontend/.prettierignore
frontend/.prettierrc.json
frontend/Dockerfile
frontend/eslint.config.js
frontend/index.html
frontend/package.json
frontend/playwright.config.ts
frontend/src/api/health.ts
frontend/src/app/providers.tsx
frontend/src/app/router.tsx
frontend/src/app/theme.ts
frontend/src/config/env.ts
frontend/src/main.tsx
frontend/src/pages/HomePage.test.tsx
frontend/src/pages/HomePage.tsx
frontend/src/pages/NotFoundPage.tsx
frontend/src/test/setup.ts
frontend/src/vite-env.d.ts
frontend/tsconfig.app.json
frontend/tsconfig.json
frontend/tsconfig.node.json
frontend/vite.config.ts
package-lock.json
package.json
scripts/smoke-test.sh
templates/.gitkeep
```
