# Architecture

## Batch 00
Monolithe modulaire dans un monorepo. React, TypeScript strict, Vite, Material UI,
TanStack Query et React Router côté navigateur. FastAPI, Pydantic, SQLAlchemy 2,
Psycopg 3 et Alembic côté serveur. PostgreSQL est la source de vérité.

Le module technique health respecte router → service → repository → database.
Le repository exécute SELECT 1 ; le service interprète la disponibilité ; le router
traduit le résultat en HTTP 200 ou 503. Aucune information de connexion n'est exposée.
Les connexions ont un délai borné ; le moteur est libéré à l'arrêt de l'application.
SQLAlchemy synchrone et endpoints synchrones exécutés par FastAPI dans son pool
évitent de bloquer la boucle asynchrone sans multiplier les abstractions.

En développement, Compose démarre PostgreSQL, backend et frontend.
Vite transmet /api au backend : le navigateur utilise la même origine.
VITE_API_BASE_URL est une valeur publique fixée au démarrage/build, jamais un secret.
Le serveur Vite est destiné au développement, pas à un déploiement de production.
La configuration backend est centralisée dans core/config.py.

## Cible future, non implémentée
OIDC/OAuth2 avec fournisseur externe compatible Keycloak ; RBAC centralisé au
Batch 01. Aucun compte, jeton factice ni moteur de permissions au Batch 00.
Documents générés depuis les données structurées ; aucune source métier DOCX/PDF.
Voir ADR 0001 pour les décisions du socle.
