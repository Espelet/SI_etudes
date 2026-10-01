# Audit de maintenabilité — 27 septembre 2026

## Périmètre et état initial

Nettoyage autorisé sans évolution métier, API, schéma, interface ou dépendance.
Les modifications DSFR et OIDC déjà présentes sont conservées ; la correction DSFR
n°6 est en attente. Les tests utilisent des conteneurs locaux et une base PostgreSQL
éphémère, sans ports publiés ni volume de données de travail.

Architecture : monolithe FastAPI synchrone / SQLAlchemy / PostgreSQL, couches router,
service, repository ; React TypeScript strict, React Query, React Router, Vite,
MUI et composants DSFR locaux. Entrées : `backend/app/main.py`,
`frontend/src/main.tsx`, `frontend/src/app/router.tsx`. Versions et commandes :
`backend/pyproject.toml`, `frontend/package.json`, `package.json`, `Makefile`.
Aucune route métier `async` avec SQL bloquant repérée. Sessions par requête,
verrou applicatif d’écriture et libération du moteur sont déjà en place.

Contrôles initiaux :

- Backend : Ruff et formatage réussis ; 63 tests sans base réussis.
- Mypy : sept erreurs dans trois tests (annotations absentes et nature passée
  comme chaîne à `model_construct`). Aucun diagnostic dans le code applicatif.
- Frontend : lint, compilation/typage et 105 tests réussis ; Prettier signale
  `StudyReviewWorkflow.test.tsx`.
- Bundle initial Vite : JavaScript 1 083,89 kB (gzip 326,74 kB), CSS 880,67 kB
  (gzip 123,44 kB). L’avertissement de chunk > 500 kB est préexistant.
- Le premier lancement Ruff/Mypy sur montage en lecture seule a échoué sur ses
  caches ; le rejeu avec `--no-cache` / `--cache-dir=/tmp/mypy-cache` résout cette
  limitation d’environnement. Les avertissements Starlette/httpx sont préexistants.

## Priorités avant modification

| Priorité | Constat et fichiers | Impact | Proposition | Risque et vérification |
|---|---|---|---|---|
| 1 — confirmé | Annotations de tests dans `test_reporting_filters.py`, `test_simulation_allocation.py`, `integration/test_study_workflow.py` ; formatage de `StudyReviewWorkflow.test.tsx` | Typage/formatage global en échec | Corriger uniquement types et présentation | Faible ; Mypy, Ruff, Prettier, tests concernés |
| 2 — confirmé | `api/client.ts`, `admin/api.ts` étalent `RequestInit.headers` comme un objet | Les variantes `Headers` et tuples perdent leurs valeurs | Normaliser avec `Headers` ; conserver les règles de priorité et le signal | Faible ; tests des trois formes, erreurs HTTP, corps JSON/Blob, en-tête de rôle |
| 2 — confirmé | Téléchargement dupliqué dans `ExportActions`, `DocumentWorkspace`, `SuperClientWorkspace` | Nettoyage divergent et maintenance triple | Fonction commune Blob → téléchargement, libération garantie | Faible ; tests succès/exception et noms de fichiers, E2E documents/exports/client |
| 3 — confirmé dans le code, gain à mesurer | `time_tracking/service.py::summary` charge chaque catégorie après son agrégation | Nombre de requêtes croissant avec les catégories | Jointure externe dans `TimeRepository`, regroupement inchangé par identifiant | Modéré ; compter SQL avant/après, vérifier totaux, dates, catégories homonymes, droits et périmètre section |
| 4 — confirmé | Documentation de modules inégale | Frontières et invariants difficiles à retrouver | Commentaires de responsabilité des modules applicatifs et explications des mécanismes sensibles | Faible ; contrôles syntaxe/types/tests, pas de commentaires paraphrasant chaque ligne |
| À mesurer | `StudyList`, `ReportWorkspace`, `DocumentWorkspace`, services de projection volumineux | Coût de lecture ; coût de rendu non établi | Profilage sur un jeu représentatif avant découpage supplémentaire | Pas de réécriture dans ce lot |
| À mesurer | Projections de portefeuille, tableau de bord et exports en mémoire ; appels à `study_read` dans des boucles | Autres N+1 possibles et consommation mémoire avec grande volumétrie | Mesurer SQL/latence/mémoire séparément par permission | Ne pas borner silencieusement les résultats ni changer les contrats |
| À mesurer | Gros bundle et imports directs de routes | Chargement initial potentiellement coûteux | Mesurer réseau/temps de démarrage avant découpage différé | Pas de chargement dynamique ajouté : préserver le comportement hors ligne |

Aucun code ou paquet n’est supprimé sur simple absence d’import statique : les
imports locaux, l’enregistrement ORM/Alembic et les scripts sont des usages réels.
La conservation des routes, statuts et modèles sera contrôlée par une comparaison
de l’OpenAPI et par la suite backend. Les performances rapportées seront limitées
aux mesures réellement réalisées.

## Corrections réalisées

1. Types des tests corrigés sans changer leurs assertions ; nature construite avec
   l’énumération existante. Formatage du test frontend corrigé.
2. Fusion des en-têtes via `Headers`, commune aux requêtes JSON et binaires.
   Priorité du rôle effectif conservée, en-têtes d’origine non mutés, signal transmis.
   Le contrat d’erreur et les requêtes existantes restent identiques.
3. `downloadBlob` mutualise trois téléchargements ; le lien est retiré et l’URL
   révoquée après le délai existant même si le clic échoue. Noms et formats inchangés.
4. Agrégation activité/catégorie en une requête dans `TimeRepository` ; les droits,
   la période inversée et le regroupement métier restent dans le service. Catégories
   désactivées, homonymes et nom « Études » sont conservés ; aucune migration.
5. Commentaires de responsabilité ajoutés dans 159 modules applicatifs, documentation
   existante conservée. Invariants de session/verrou, cache de rôle et plafond de
   simulation expliqués. Points d’entrée de build/test documentés. La carte complète
   est dans [CODE_MAINTENANCE](CODE_MAINTENANCE.md). Les noms de cas de tests décrivent
   leurs comportements ; aucune paraphrase systématique des instructions.
6. Deux parcours E2E anciens sont remis en accord avec l’interface déjà présente :
   Plan de charges dans les onglets Pilotage du central et export sur la page Exports.
   Leur première exécution a échoué sur les anciens sélecteurs. L’interface n’a pas
   été changée pour satisfaire ces tests.

## Mesures et preuve de conservation

| Mesure | Avant | Après | Limite |
|---|---:|---:|---|
| SELECT de `TimeTrackingService.summary` | 5 | 2 | Session froide, trois catégories ; inclut la lecture du profil, exclut l’authentification HTTP |
| Bundle JavaScript Vite | 1 083,89 kB | 1 083,69 kB | Même image et dépendances, bundle de production ; baisse marginale |
| JavaScript gzip | 326,74 kB | 326,70 kB | Aucun gain de démarrage ou de rendu déduit |
| CSS / gzip | 880,67 / 123,44 kB | 880,67 / 123,44 kB | Inchangé |

Le test SQL vérifie également les totaux Decimal, les dates inclusives, le vide,
les droits et l’exclusion des études hors section d’un chef de section. La réduction
mesurée est de trois SELECT (60 %) dans ce seul scénario ; pas de mesure de latence
ou mémoire à grande échelle. L’OpenAPI sérialisé trié est identique avant/après.
Comparaison des AST Python : 90 modules applicatifs inchangés hors documentation,
les deux seuls modules de logique modifiés étant le service et le repository de
pointage. Aucun lockfile, modèle ORM ni version de dépendance modifié par ce lot.

## Vérifications exécutées

Les commandes ci-dessous sont exécutées dans les images locales existantes, avec
montages du code courant. Projet Compose isolé `si-cleanup-audit`, PostgreSQL 17
en `tmpfs`, base fictive `dsfr_contracts_test`, sans exposition de ports ; configuration
de recette temporaire `/tmp/dsfr5-compose.yml`. Aucun test sur la base de travail.

| Commande dans le conteneur | Résultat |
|---|---|
| `/app/.venv/bin/ruff check --no-cache .` | Réussi |
| `/app/.venv/bin/ruff format --no-cache --check .` | Réussi, 166 fichiers |
| `/app/.venv/bin/mypy --cache-dir=/tmp/mypy-cache` | Réussi, 165 fichiers ; sept erreurs initiales corrigées |
| `/app/.venv/bin/pytest -m "not integration" -q` initial | 63 réussis, 57 désélectionnés |
| `RUN_INTEGRATION=1 /app/.venv/bin/pytest -q -p no:cacheprovider` | Avant : 109 réussis / 11 échecs ; après : 111 réussis / mêmes 11 échecs |
| `pytest -q -s tests/integration/test_time_summary.py` | Mesure avant : 5 SELECT ; après : 2 ; test de périmètre supplémentaire réussi dans la suite complète |
| Tests ciblés workflow, filtres et allocation après typage | 5 réussis (incluant la première mesure SQL) |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | Réussis |
| `npm run build -- --outDir /tmp/cleanup-dist` | Réussi ; avertissement de taille de chunk et annotations Zod préexistants |
| `npm test -- --maxWorkers=2` | 114 tests / 34 fichiers réussis ; initialement 105 / 31 |
| Playwright Chromium, 13 parcours, `--workers=1` | Première passe : 11 réussis, deux sélecteurs obsolètes corrigés ; rejeu consigné ci-dessous |
| OpenAPI : `json.dumps(create_app().openapi(), sort_keys=True)` puis `cmp` | Identique |
| `git diff --check` | Réussi |

## Problèmes restants et suites prioritaires

La suite backend globale n’est **pas verte**. Les onze échecs présents avant et
après sont dans : `test_assignment` (2), `test_demo` (1), `test_monthly_workforce`
(2), `test_planning` (2), `test_site_assignment` (1), `test_study_distribution` (1),
`test_time_tracking` (2). Plusieurs fixtures utilisent la planification à la
création désormais interdite ; la liste des rôles oublie Super Client et les
attentes de démonstration ont vieilli. Les tests d’intégration traversent les
migrations ; aucun échec de migration n’a été observé. Ne pas désactiver les tests
ni assouplir les règles métier pour obtenir un résultat vert. Prochaine action :
remettre leurs fixtures au circuit RP → chef de section → pilote local puis réévaluer
leurs assertions spécifiques, sans modifier les contrats.

Autres priorités : profiler les projections et exports sur une volumétrie de
référence ; mesurer le coût de chargement du bundle avant tout découpage ; poursuivre
les extractions ciblées seulement si elles simplifient une responsabilité identifiée.
Le script de reprovisionnement de test reste une commande destructive réservée à
sa base dédiée : son encadrement des variables SQL mérite une revue séparée avant
d’élargir son usage. Il n’a pas été exécuté pendant cet audit.

Pas de recette de lecteur d’écran, d’audit sécurité exhaustif ni de profilage de
charge à grande échelle dans ce lot. Les avertissements de dépréciation Starlette
restent à traiter dans une évolution de dépendances distincte. La correction DSFR
n°6 et les contenus institutionnels demeurent hors de ce nettoyage.

## Fichiers de ce lot

Cette liste distingue les modifications du nettoyage de celles déjà présentes
au démarrage. La majorité des fichiers ne reçoit que des commentaires ; aucun
commit ni effacement de modifications locales n’a été effectué.

- [README.md](../README.md)
- [backend/Dockerfile](../backend/Dockerfile)
- [backend/alembic/env.py](../backend/alembic/env.py)
- [backend/app/__init__.py](../backend/app/__init__.py)
- [backend/app/core/__init__.py](../backend/app/core/__init__.py)
- [backend/app/core/auth_router.py](../backend/app/core/auth_router.py)
- [backend/app/core/config.py](../backend/app/core/config.py)
- [backend/app/core/context.py](../backend/app/core/context.py)
- [backend/app/core/errors.py](../backend/app/core/errors.py)
- [backend/app/core/security.py](../backend/app/core/security.py)
- [backend/app/db/__init__.py](../backend/app/db/__init__.py)
- [backend/app/db/base.py](../backend/app/db/base.py)
- [backend/app/db/models.py](../backend/app/db/models.py)
- [backend/app/db/session.py](../backend/app/db/session.py)
- [backend/app/main.py](../backend/app/main.py)
- [backend/app/modules/__init__.py](../backend/app/modules/__init__.py)
- [backend/app/modules/administration/__init__.py](../backend/app/modules/administration/__init__.py)
- [backend/app/modules/administration/models.py](../backend/app/modules/administration/models.py)
- [backend/app/modules/administration/repository.py](../backend/app/modules/administration/repository.py)
- [backend/app/modules/administration/router.py](../backend/app/modules/administration/router.py)
- [backend/app/modules/administration/schemas.py](../backend/app/modules/administration/schemas.py)
- [backend/app/modules/administration/service.py](../backend/app/modules/administration/service.py)
- [backend/app/modules/clients/__init__.py](../backend/app/modules/clients/__init__.py)
- [backend/app/modules/clients/models.py](../backend/app/modules/clients/models.py)
- [backend/app/modules/clients/repository.py](../backend/app/modules/clients/repository.py)
- [backend/app/modules/clients/router.py](../backend/app/modules/clients/router.py)
- [backend/app/modules/clients/schemas.py](../backend/app/modules/clients/schemas.py)
- [backend/app/modules/clients/service.py](../backend/app/modules/clients/service.py)
- [backend/app/modules/clients/transverse_router.py](../backend/app/modules/clients/transverse_router.py)
- [backend/app/modules/clients/transverse_schemas.py](../backend/app/modules/clients/transverse_schemas.py)
- [backend/app/modules/clients/transverse_service.py](../backend/app/modules/clients/transverse_service.py)
- [backend/app/modules/documents/docx.py](../backend/app/modules/documents/docx.py)
- [backend/app/modules/documents/models.py](../backend/app/modules/documents/models.py)
- [backend/app/modules/documents/pdf.py](../backend/app/modules/documents/pdf.py)
- [backend/app/modules/documents/repository.py](../backend/app/modules/documents/repository.py)
- [backend/app/modules/documents/router.py](../backend/app/modules/documents/router.py)
- [backend/app/modules/documents/schemas.py](../backend/app/modules/documents/schemas.py)
- [backend/app/modules/documents/service.py](../backend/app/modules/documents/service.py)
- [backend/app/modules/exports/formatting.py](../backend/app/modules/exports/formatting.py)
- [backend/app/modules/exports/repository.py](../backend/app/modules/exports/repository.py)
- [backend/app/modules/exports/router.py](../backend/app/modules/exports/router.py)
- [backend/app/modules/exports/service.py](../backend/app/modules/exports/service.py)
- [backend/app/modules/health/__init__.py](../backend/app/modules/health/__init__.py)
- [backend/app/modules/health/repository.py](../backend/app/modules/health/repository.py)
- [backend/app/modules/health/router.py](../backend/app/modules/health/router.py)
- [backend/app/modules/health/schemas.py](../backend/app/modules/health/schemas.py)
- [backend/app/modules/health/service.py](../backend/app/modules/health/service.py)
- [backend/app/modules/planning/models.py](../backend/app/modules/planning/models.py)
- [backend/app/modules/planning/repository.py](../backend/app/modules/planning/repository.py)
- [backend/app/modules/planning/review.py](../backend/app/modules/planning/review.py)
- [backend/app/modules/planning/review_repository.py](../backend/app/modules/planning/review_repository.py)
- [backend/app/modules/planning/router.py](../backend/app/modules/planning/router.py)
- [backend/app/modules/planning/schemas.py](../backend/app/modules/planning/schemas.py)
- [backend/app/modules/planning/service.py](../backend/app/modules/planning/service.py)
- [backend/app/modules/planning/simulation_allocation.py](../backend/app/modules/planning/simulation_allocation.py)
- [backend/app/modules/planning/workforce.py](../backend/app/modules/planning/workforce.py)
- [backend/app/modules/sites/__init__.py](../backend/app/modules/sites/__init__.py)
- [backend/app/modules/sites/models.py](../backend/app/modules/sites/models.py)
- [backend/app/modules/studies/distribution.py](../backend/app/modules/studies/distribution.py)
- [backend/app/modules/studies/models.py](../backend/app/modules/studies/models.py)
- [backend/app/modules/studies/nature.py](../backend/app/modules/studies/nature.py)
- [backend/app/modules/studies/options.py](../backend/app/modules/studies/options.py)
- [backend/app/modules/studies/repository.py](../backend/app/modules/studies/repository.py)
- [backend/app/modules/studies/router.py](../backend/app/modules/studies/router.py)
- [backend/app/modules/studies/schemas.py](../backend/app/modules/studies/schemas.py)
- [backend/app/modules/studies/service.py](../backend/app/modules/studies/service.py)
- [backend/app/modules/time_tracking/models.py](../backend/app/modules/time_tracking/models.py)
- [backend/app/modules/time_tracking/repository.py](../backend/app/modules/time_tracking/repository.py)
- [backend/app/modules/time_tracking/router.py](../backend/app/modules/time_tracking/router.py)
- [backend/app/modules/time_tracking/schemas.py](../backend/app/modules/time_tracking/schemas.py)
- [backend/app/modules/time_tracking/service.py](../backend/app/modules/time_tracking/service.py)
- [backend/app/modules/users/__init__.py](../backend/app/modules/users/__init__.py)
- [backend/app/modules/users/bootstrap.py](../backend/app/modules/users/bootstrap.py)
- [backend/app/modules/users/models.py](../backend/app/modules/users/models.py)
- [backend/app/modules/users/repository.py](../backend/app/modules/users/repository.py)
- [backend/app/modules/users/router.py](../backend/app/modules/users/router.py)
- [backend/app/modules/users/schemas.py](../backend/app/modules/users/schemas.py)
- [backend/app/modules/users/service.py](../backend/app/modules/users/service.py)
- [backend/app/modules/vehicle_parks/__init__.py](../backend/app/modules/vehicle_parks/__init__.py)
- [backend/app/modules/vehicle_parks/models.py](../backend/app/modules/vehicle_parks/models.py)
- [backend/tests/integration/test_study_workflow.py](../backend/tests/integration/test_study_workflow.py)
- [backend/tests/integration/test_time_summary.py](../backend/tests/integration/test_time_summary.py)
- [backend/tests/test_reporting_filters.py](../backend/tests/test_reporting_filters.py)
- [backend/tests/test_simulation_allocation.py](../backend/tests/test_simulation_allocation.py)
- [docs/AUDIT_MAINTENABILITE.md](AUDIT_MAINTENABILITE.md)
- [docs/CODE_MAINTENANCE.md](CODE_MAINTENANCE.md)
- [e2e/documents.spec.ts](../e2e/documents.spec.ts)
- [e2e/exports.spec.ts](../e2e/exports.spec.ts)
- [frontend/Dockerfile](../frontend/Dockerfile)
- [frontend/eslint.config.js](../frontend/eslint.config.js)
- [frontend/playwright.config.ts](../frontend/playwright.config.ts)
- [frontend/src/admin/ActiveFilters.tsx](../frontend/src/admin/ActiveFilters.tsx)
- [frontend/src/admin/AdminLayout.tsx](../frontend/src/admin/AdminLayout.tsx)
- [frontend/src/admin/AssignmentWorkspace.tsx](../frontend/src/admin/AssignmentWorkspace.tsx)
- [frontend/src/admin/AuditPage.tsx](../frontend/src/admin/AuditPage.tsx)
- [frontend/src/admin/CapacityMonths.tsx](../frontend/src/admin/CapacityMonths.tsx)
- [frontend/src/admin/CentralStudyValidation.tsx](../frontend/src/admin/CentralStudyValidation.tsx)
- [frontend/src/admin/CentralSummary.tsx](../frontend/src/admin/CentralSummary.tsx)
- [frontend/src/admin/ClientOrganizationLink.tsx](../frontend/src/admin/ClientOrganizationLink.tsx)
- [frontend/src/admin/ClientWorkspace.tsx](../frontend/src/admin/ClientWorkspace.tsx)
- [frontend/src/admin/DataTable.tsx](../frontend/src/admin/DataTable.tsx)
- [frontend/src/admin/DocumentContentEditor.tsx](../frontend/src/admin/DocumentContentEditor.tsx)
- [frontend/src/admin/DocumentWorkspace.tsx](../frontend/src/admin/DocumentWorkspace.tsx)
- [frontend/src/admin/ExportActions.tsx](../frontend/src/admin/ExportActions.tsx)
- [frontend/src/admin/ExportWorkspace.tsx](../frontend/src/admin/ExportWorkspace.tsx)
- [frontend/src/admin/LoadHeatmap.tsx](../frontend/src/admin/LoadHeatmap.tsx)
- [frontend/src/admin/LocalWorkspace.tsx](../frontend/src/admin/LocalWorkspace.tsx)
- [frontend/src/admin/ProjectWorkspace.tsx](../frontend/src/admin/ProjectWorkspace.tsx)
- [frontend/src/admin/ReferencePage.tsx](../frontend/src/admin/ReferencePage.tsx)
- [frontend/src/admin/ReportWorkspace.tsx](../frontend/src/admin/ReportWorkspace.tsx)
- [frontend/src/admin/SimulationComparison.tsx](../frontend/src/admin/SimulationComparison.tsx)
- [frontend/src/admin/SimulationDisplacements.tsx](../frontend/src/admin/SimulationDisplacements.tsx)
- [frontend/src/admin/SimulationResults.tsx](../frontend/src/admin/SimulationResults.tsx)
- [frontend/src/admin/SiteAssignmentWorkspace.tsx](../frontend/src/admin/SiteAssignmentWorkspace.tsx)
- [frontend/src/admin/StudyDistribution.tsx](../frontend/src/admin/StudyDistribution.tsx)
- [frontend/src/admin/StudyForm.tsx](../frontend/src/admin/StudyForm.tsx)
- [frontend/src/admin/StudyList.tsx](../frontend/src/admin/StudyList.tsx)
- [frontend/src/admin/StudyOverview.tsx](../frontend/src/admin/StudyOverview.tsx)
- [frontend/src/admin/StudyPlanningHistory.tsx](../frontend/src/admin/StudyPlanningHistory.tsx)
- [frontend/src/admin/StudyReviewWorkflow.test.tsx](../frontend/src/admin/StudyReviewWorkflow.test.tsx)
- [frontend/src/admin/StudyReviewWorkflow.tsx](../frontend/src/admin/StudyReviewWorkflow.tsx)
- [frontend/src/admin/StudyWorkflow.tsx](../frontend/src/admin/StudyWorkflow.tsx)
- [frontend/src/admin/SuperClientWorkspace.tsx](../frontend/src/admin/SuperClientWorkspace.tsx)
- [frontend/src/admin/UserPage.tsx](../frontend/src/admin/UserPage.tsx)
- [frontend/src/admin/WeeklyReviewWorkspace.tsx](../frontend/src/admin/WeeklyReviewWorkspace.tsx)
- [frontend/src/admin/WorkforceWorkspace.tsx](../frontend/src/admin/WorkforceWorkspace.tsx)
- [frontend/src/admin/api.test.tsx](../frontend/src/admin/api.test.tsx)
- [frontend/src/admin/api.ts](../frontend/src/admin/api.ts)
- [frontend/src/admin/clientConstants.ts](../frontend/src/admin/clientConstants.ts)
- [frontend/src/admin/documentContent.ts](../frontend/src/admin/documentContent.ts)
- [frontend/src/admin/formatHours.ts](../frontend/src/admin/formatHours.ts)
- [frontend/src/admin/project/ActivityHistory.tsx](../frontend/src/admin/project/ActivityHistory.tsx)
- [frontend/src/admin/project/StudyPortfolio.tsx](../frontend/src/admin/project/StudyPortfolio.tsx)
- [frontend/src/admin/project/WeeklyGrid.tsx](../frontend/src/admin/project/WeeklyGrid.tsx)
- [frontend/src/admin/project/types.ts](../frontend/src/admin/project/types.ts)
- [frontend/src/admin/review/ReviewPrint.tsx](../frontend/src/admin/review/ReviewPrint.tsx)
- [frontend/src/admin/review/ReviewStudyPanel.tsx](../frontend/src/admin/review/ReviewStudyPanel.tsx)
- [frontend/src/admin/review/SuperClientReview.tsx](../frontend/src/admin/review/SuperClientReview.tsx)
- [frontend/src/admin/studyFormData.ts](../frontend/src/admin/studyFormData.ts)
- [frontend/src/admin/studyViews/DateFilterFields.tsx](../frontend/src/admin/studyViews/DateFilterFields.tsx)
- [frontend/src/admin/studyViews/FilterMenu.tsx](../frontend/src/admin/studyViews/FilterMenu.tsx)
- [frontend/src/admin/studyViews/MonthWindow.tsx](../frontend/src/admin/studyViews/MonthWindow.tsx)
- [frontend/src/admin/studyViews/PlanFilters.tsx](../frontend/src/admin/studyViews/PlanFilters.tsx)
- [frontend/src/admin/studyViews/config.ts](../frontend/src/admin/studyViews/config.ts)
- [frontend/src/admin/studyViews/monthRange.ts](../frontend/src/admin/studyViews/monthRange.ts)
- [frontend/src/admin/studyViews/temporal.ts](../frontend/src/admin/studyViews/temporal.ts)
- [frontend/src/admin/superClientReviewData.ts](../frontend/src/admin/superClientReviewData.ts)
- [frontend/src/admin/types.ts](../frontend/src/admin/types.ts)
- [frontend/src/api/client.test.tsx](../frontend/src/api/client.test.tsx)
- [frontend/src/api/client.ts](../frontend/src/api/client.ts)
- [frontend/src/api/download.test.tsx](../frontend/src/api/download.test.tsx)
- [frontend/src/api/download.ts](../frontend/src/api/download.ts)
- [frontend/src/api/health.ts](../frontend/src/api/health.ts)
- [frontend/src/app/providers.tsx](../frontend/src/app/providers.tsx)
- [frontend/src/app/router.tsx](../frontend/src/app/router.tsx)
- [frontend/src/app/theme.ts](../frontend/src/app/theme.ts)
- [frontend/src/auth/AuthProvider.tsx](../frontend/src/auth/AuthProvider.tsx)
- [frontend/src/auth/CallbackPage.tsx](../frontend/src/auth/CallbackPage.tsx)
- [frontend/src/auth/context.ts](../frontend/src/auth/context.ts)
- [frontend/src/config/env.ts](../frontend/src/config/env.ts)
- [frontend/src/design-system/SiteFrame.tsx](../frontend/src/design-system/SiteFrame.tsx)
- [frontend/src/design-system/WorkspaceNavigation.tsx](../frontend/src/design-system/WorkspaceNavigation.tsx)
- [frontend/src/design-system/charts/ChartFrame.tsx](../frontend/src/design-system/charts/ChartFrame.tsx)
- [frontend/src/design-system/components/Badge.tsx](../frontend/src/design-system/components/Badge.tsx)
- [frontend/src/design-system/components/Button.tsx](../frontend/src/design-system/components/Button.tsx)
- [frontend/src/design-system/components/Checkbox.tsx](../frontend/src/design-system/components/Checkbox.tsx)
- [frontend/src/design-system/components/DetailView.tsx](../frontend/src/design-system/components/DetailView.tsx)
- [frontend/src/design-system/components/Field.tsx](../frontend/src/design-system/components/Field.tsx)
- [frontend/src/design-system/components/Message.tsx](../frontend/src/design-system/components/Message.tsx)
- [frontend/src/design-system/components/Modal.tsx](../frontend/src/design-system/components/Modal.tsx)
- [frontend/src/design-system/components/Pagination.tsx](../frontend/src/design-system/components/Pagination.tsx)
- [frontend/src/design-system/components/Table.tsx](../frontend/src/design-system/components/Table.tsx)
- [frontend/src/design-system/components/Tabs.tsx](../frontend/src/design-system/components/Tabs.tsx)
- [frontend/src/design-system/components/Tag.tsx](../frontend/src/design-system/components/Tag.tsx)
- [frontend/src/design-system/components/index.ts](../frontend/src/design-system/components/index.ts)
- [frontend/src/main.tsx](../frontend/src/main.tsx)
- [frontend/src/pages/HomePage.tsx](../frontend/src/pages/HomePage.tsx)
- [frontend/src/pages/NotFoundPage.tsx](../frontend/src/pages/NotFoundPage.tsx)
- [frontend/src/test/setup.ts](../frontend/src/test/setup.ts)
- [frontend/vite.config.ts](../frontend/vite.config.ts)
- [scripts/provision-test-db.sh](../scripts/provision-test-db.sh)
- [scripts/smoke-test.sh](../scripts/smoke-test.sh)

## Clôture de la recette

Le rejeu des quatre parcours documents/exports réussit (17,1 s) après correction
des deux sélecteurs obsolètes. Les 13 parcours ont ainsi été validés : 11 dans la
passe générale et les deux corrigés dans ce rejeu (qui inclut aussi deux parcours
déjà réussis). Pas de prétention à une nouvelle passe complète de 13 tests.
Ruff, formatage (166 fichiers), Mypy (165 fichiers), lint, typage et formatage
frontend sont réussis sur l’état final. L’environnement `si-cleanup-audit` a été
arrêté et sa base en mémoire supprimée. Les conteneurs de travail et leurs données
n’ont pas été redémarrés ni modifiés : les corrections sont dans le dépôt.
