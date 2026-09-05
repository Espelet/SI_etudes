# Règles permanentes du SI Études

Lire dans l'ordre AGENTS.md, docs/CDCF.md, docs/ROADMAP.md,
docs/ARCHITECTURE.md, docs/DATA_MODEL.md, docs/PERMISSIONS.md puis docs/adr/.
Le CDCF définit la cible, la roadmap l'ordre et le batch le périmètre autorisé.
Présenter un plan avant de coder. Ne pas passer au batch suivant sans demande.
Signaler les contradictions structurantes et attendre une décision explicite.

- Monorepo React/TypeScript strict et FastAPI/Python typé.
- Backend par domaines : router → service → repository → PostgreSQL.
- Aucun accès SQLAlchemy dans les routers ; aucune logique métier dans les repositories.
- PostgreSQL est la source de vérité ; DOCX/PDF sont des représentations.
- Pas de double saisie ; données structurantes exportables ; parc transverse.
- Permissions centralisées et vérifiées côté backend ; frontend non autoritaire.
- Aucun secret ni donnée opérationnelle réelle dans Git ou les fixtures.
- Historiser les changements structurants lors des batches concernés.
- Code simple, explicite, typé et testé ; dépendances justifiées.
- Pas de microservices, Kubernetes, Kafka, RabbitMQ, GraphQL, Redis, CQRS
  ou event sourcing sans besoin démontré et décision validée.
- Pas de refactoring massif ni d'anticipation des batches futurs.
- Fin de batch : tests backend/frontend, lint, typage, migrations et E2E utiles ;
  consigner fichiers modifiés, critères de recette et limites.
