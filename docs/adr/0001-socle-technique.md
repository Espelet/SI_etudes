# ADR 0001 — Socle technique

Statut : retenu dans le cadre du plan Batch 00 validé par l'utilisateur.

## Contexte
Dépôt initial documentaire ; application vide nécessaire avant les fonctions métier.

## Décisions
- Monorepo et monolithe modulaire ; stack imposée conservée.
- Python 3.13, Node 22 et PostgreSQL 17 comme lignes de versions du socle.
- SQLAlchemy 2 synchrone avec Psycopg 3 ; sessions par opération de santé.
- Configuration Pydantic Settings ; dépendances Python verrouillées par uv,
  JavaScript par npm. Psycopg assure la connexion PostgreSQL ; Emotion est requis
  par Material UI ; React Router fournit le routing ; jsdom le DOM de test.
- Santé incluant SELECT 1 : 200 si disponible, 503 sinon. L'endpoint joue donc
  le rôle de readiness et dépend explicitement de PostgreSQL.
- Migration initiale sans table métier, pour vérifier la chaîne Alembic.
- Proxy Vite /api ; Compose de développement et GitLab CI minimale.
- Workspace npm racine : Playwright est partagé avec le répertoire e2e, avec un
  seul package-lock.json. Une surcharge Compose isole la base de test.
- Playwright vérifie le seul parcours technique navigateur → API → PostgreSQL.

## Conséquences
Aucune fonctionnalité métier ni authentification au Batch 00. Les répertoires métier
sont réservés sans implémentation. Les dépendances Table, formulaires, Zod, ECharts
et génération documentaire arriveront avec les besoins de leurs batches.
La production, le RBAC et les intégrations ne sont pas couverts par ce socle.
