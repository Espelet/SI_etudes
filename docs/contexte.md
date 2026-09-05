Tu travailles sur la création du **SI Études du SMITer**.

Le projet doit être développé de manière incrémentale, conformément aux documents de référence présents dans le dépôt.

## 1. Documents de référence obligatoires

Avant toute action, lis intégralement et dans cet ordre :

1. `AGENTS.md`
2. `docs/CDCF.md`
3. `docs/ROADMAP.md`
4. `docs/ARCHITECTURE.md`
5. `docs/DATA_MODEL.md`
6. `docs/PERMISSIONS.md`
7. les ADR présents dans `docs/adr/`

Ces documents constituent les références du projet.

Règle de priorité :

* le **CDCF** définit la cible fonctionnelle ;
* la **ROADMAP** définit l’ordre de construction ;
* le **batch en cours** définit le périmètre autorisé ;
* `AGENTS.md` définit les règles permanentes de développement ;
* les ADR définissent les décisions d’architecture déjà prises.

En cas de contradiction, ne tranche pas seul sur une décision structurante : expose clairement le problème et propose les options possibles.

---

# 2. Objectif général du SI

Le SI Études est une plateforme web métier destinée à permettre :

* la gestion complète du cycle de vie des études ;
* le pointage de l’activité au niveau du responsable de projet ;
* le suivi des charges consommées et restantes ;
* la gestion du portefeuille individuel ;
* le pilotage local par section / bureau d’études ;
* le pilotage central multi-sites ;
* la priorisation des études ;
* la prise en compte du parc de véhicules comme donnée dimensionnante ;
* l’aide à l’affectation des études ;
* la gestion et la génération documentaire ;
* la validation des documents ;
* l’exploitation du dossier de réparation et de contrôle directement en atelier ;
* la saisie des contrôles par les opérateurs ;
* l’export complet des données en CSV ;
* l’administration fonctionnelle par le pilote central.

Principe directeur :

**Le responsable de projet produit la donnée ; le niveau local pilote la production ; le niveau central pilote le processus et administre fonctionnellement l’outil.**

Une donnée ne doit être saisie qu’une seule fois.

PostgreSQL constitue la source de vérité métier.

Les documents DOCX et PDF sont des représentations de données structurées et ne doivent jamais devenir la source de vérité.

---

# 3. Stack technique imposée

## Frontend

Utiliser :

* React ;
* TypeScript en mode strict ;
* Vite ;
* Material UI ;
* TanStack Query ;
* TanStack Table ;
* React Hook Form ;
* Zod ;
* Apache ECharts.

## Backend

Utiliser :

* Python ;
* FastAPI ;
* SQLAlchemy 2 ;
* Pydantic ;
* Alembic.

Architecture backend obligatoire :

```text
router
  -> service
      -> repository
          -> database
```

Règles :

* les routers ne doivent jamais accéder directement à SQLAlchemy ;
* la logique métier appartient aux services ;
* les repositories assurent uniquement la persistance et la lecture des données ;
* le backend doit être organisé par domaines métier.

## Base de données

Utiliser PostgreSQL.

## Authentification / autorisation

Prévoir une architecture compatible OpenID Connect / OAuth2, avec Keycloak comme cible possible.

Mettre en place un RBAC centralisé.

Profils minimum :

* `RESPONSABLE_PROJET`
* `OPERATEUR_ATELIER`
* `CHEF_SECTION`
* `CHEF_BE`
* `PILOTE_LOCAL`
* `PILOTE_CENTRAL`

Le `PILOTE_CENTRAL` agit également comme administrateur fonctionnel.

## Tests

Backend :

* pytest ;
* pytest-asyncio ;
* httpx ;
* Ruff ;
* mypy.

Frontend :

* Vitest ;
* React Testing Library ;
* ESLint ;
* Prettier ;
* TypeScript strict.

End-to-end :

* Playwright.

## Infrastructure

Utiliser :

* Git ;
* Docker ;
* Docker Compose ;
* GitLab CI si possible.

---

# 4. Principes d’architecture permanents

Tu dois respecter les règles suivantes pendant tout le projet.

## Données

* PostgreSQL est la source de vérité.
* Les documents générés ne sont jamais la source métier.
* Une donnée existante ne doit pas être ressaisie à plusieurs niveaux.
* Les données structurantes doivent rester exportables.
* Le parc de véhicules ou de matériels est une donnée structurante du SI.

Le parc doit pouvoir intervenir dans :

* le suivi ;
* le filtrage ;
* la priorisation ;
* l’affectation ;
* le plan de charges ;
* les indicateurs ;
* l’aide à la décision.

## Sécurité

* toutes les permissions sont vérifiées côté backend ;
* le frontend ne constitue jamais une autorité de sécurité ;
* les droits doivent être centralisés ;
* ne jamais disperser des conditions du type `if role == "admin"` dans le code métier ;
* ne jamais stocker de secrets dans Git.

## Traçabilité

Historiser notamment :

* changement de profil utilisateur ;
* changement de rattachement ;
* changement de priorité d’un parc ;
* changement d’affectation d’une étude ;
* changement de statut ;
* validation documentaire ;
* saisie et modification de contrôles atelier.

## Maintenabilité

Ne pas introduire :

* microservices ;
* Kubernetes ;
* Kafka ;
* RabbitMQ ;
* GraphQL ;
* Redis ;
* CQRS ;
* event sourcing ;

sauf besoin démontré et décision d’architecture explicitement validée.

Privilégier le code simple, explicite, typé et testé.

---

# 5. Organisation du projet

Le dépôt doit suivre cette structure logique :

```text
si-etudes/
├── AGENTS.md
├── README.md
├── docs/
├── backend/
├── frontend/
├── templates/
├── scripts/
├── e2e/
├── docker-compose.yml
└── .gitlab-ci.yml
```

Backend par domaines :

```text
backend/app/modules/
├── users/
├── sites/
├── vehicle_parks/
├── studies/
├── assignments/
├── time_entries/
├── capacities/
├── planning/
├── documents/
├── workflows/
├── workshop/
├── indicators/
├── exports/
└── administration/
```

---

# 6. Méthode de travail obligatoire

Tu vas travailler **batch par batch**.

Tu ne dois jamais développer plusieurs batches simultanément.

Pour chaque batch :

1. lire les documents de référence ;
2. analyser l’existant ;
3. reformuler le périmètre ;
4. identifier les modèles concernés ;
5. identifier les endpoints nécessaires ;
6. identifier les composants frontend nécessaires ;
7. identifier les permissions ;
8. identifier les migrations Alembic ;
9. identifier les tests ;
10. présenter un plan d’implémentation.

Ne commence pas le code avant d’avoir présenté ce plan.

Pendant l’implémentation :

* reste strictement dans le périmètre du batch ;
* n’anticipe pas les fonctionnalités futures ;
* ne crée pas d’abstractions inutiles ;
* n’effectue pas de refactoring massif hors périmètre ;
* réutilise l’existant ;
* maintiens les tests ;
* maintiens le typage ;
* justifie toute nouvelle dépendance.

À la fin de chaque batch :

* exécute les tests backend ;
* exécute les tests frontend ;
* exécute les linters ;
* exécute les vérifications de type ;
* vérifie les migrations ;
* liste les fichiers modifiés ;
* indique les critères de recette validés ;
* liste les éventuelles limites connues ;
* ne commence pas le batch suivant.

Une fonctionnalité n’est terminée que lorsque ses critères de recette sont satisfaits.

---

# 7. Batch à lancer maintenant

Tu dois commencer exclusivement par :

# BATCH 00 – SOCLE TECHNIQUE

Objectif :

Créer une application vide mais entièrement fonctionnelle constituant le socle de tous les développements futurs.

## Backend à mettre en place

* FastAPI ;
* SQLAlchemy ;
* Alembic ;
* PostgreSQL ;
* pytest ;
* Ruff ;
* mypy ;
* configuration centralisée ;
* endpoint `/api/v1/health`.

## Frontend à mettre en place

* React ;
* TypeScript strict ;
* Vite ;
* Material UI ;
* TanStack Query ;
* Vitest ;
* structure initiale de routing ;
* gestion de la configuration d’environnement ;
* page d’accueil minimale.

## Infrastructure à mettre en place

* Docker Compose ;
* PostgreSQL ;
* backend ;
* frontend ;
* `.env.example` ;
* `.gitignore` ;
* `Makefile` ;
* configuration Git cohérente ;
* CI minimale ;
* structure complète du dépôt.

## Critères de recette du batch 00

Le batch est terminé uniquement si :

* PostgreSQL démarre ;
* le backend démarre ;
* le frontend démarre ;
* `GET /api/v1/health` retourne `200 OK` ;
* le frontend peut appeler l’API ;
* les tests backend passent ;
* les tests frontend passent ;
* Ruff passe ;
* mypy passe ;
* ESLint passe ;
* TypeScript compile sans erreur ;
* Docker Compose fonctionne ;
* aucune fonctionnalité métier n’a été implémentée.

---

# 8. Première action attendue

Ne code rien immédiatement.

Commence par :

1. analyser les documents disponibles ;
2. vérifier l’arborescence actuelle du dépôt ;
3. identifier ce qui manque pour le Batch 00 ;
4. proposer l’arborescence cible exacte ;
5. proposer les dépendances à installer ;
6. proposer les fichiers à créer ;
7. proposer les commandes d’initialisation ;
8. proposer les tests initiaux ;
9. proposer le plan d’implémentation détaillé du Batch 00.

Après cette analyse, attends ma validation avant de commencer à modifier les fichiers.

Important :

Le CDCF décrit la cible finale, mais tu ne dois pas implémenter les fonctionnalités métier maintenant.

Le seul objectif actuel est de terminer proprement le **Batch 00 – Socle technique**.
