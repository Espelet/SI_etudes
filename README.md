# SI Études — SMITer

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

## Vérifications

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
npm ci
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

- [Règles de développement](AGENTS.md)
- [CDCF](docs/CDCF.md) et [roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md), [données](docs/DATA_MODEL.md), [permissions](docs/PERMISSIONS.md)
- [ADR du socle](docs/adr/0001-socle-technique.md)
- [Recette Batch 00](docs/BATCH_00.md)
