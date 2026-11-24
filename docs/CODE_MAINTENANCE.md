# Guide de lecture et de maintenance

Le code applicatif est documenté au niveau des modules : responsabilités, frontières
et invariants. Les commentaires existants sont conservés. Les explications internes
se concentrent sur le verrou de mutation, le périmètre de session, l’isolation du
cache par rôle, les allocations mensuelles et la libération des téléchargements.
Les tests nomment leurs comportements attendus ; migrations et commandes déjà
commentées restent la référence pour leurs effets. On ne paraphrase pas chaque
instruction et on ne prétend pas documenter les dépendances tierces.

## Parcours de lecture

1. `frontend/src/main.tsx` → providers → router → workspace → hooks API.
2. `backend/app/main.py` → contexte authentifié → router → service → repository.
3. Les modèles SQLAlchemy décrivent la persistance ; les schémas Pydantic décrivent
   les contrats. `app/db/models.py` enregistre tous les modèles auprès d’Alembic :
   ses imports ne sont pas du code mort.
4. Les droits effectifs sont appliqués côté serveur. Les menus frontend sont une
   présentation de ces droits, jamais une autorisation suffisante.
5. Les propositions d’étude et leurs validations passent par `studies/workflow.py`.
   Les simulations sont consultatives ; les calculs ne doivent pas écrire le plan.

## Conventions de modification

- Conserver les contrôles de permission et les limites de transaction dans les
  services. Une extraction de requête ne déplace pas les décisions métier.
- Conserver les signaux d’annulation et normaliser `HeadersInit` aux frontières HTTP.
- Utiliser `downloadBlob` pour les fichiers générés ; garder leur nom et leur format.
- Tester les homonymes, les valeurs absentes, le périmètre et les dates inclusives
  avant de remplacer une agrégation SQL.
- Commenter la raison d’une contrainte ou d’un ordre d’opérations, pas la syntaxe.
- Faire évoluer ce guide et les commentaires de module avec leurs responsabilités.

## Commandes et limites

Les commandes usuelles sont dans le `Makefile`. Pour les mesures de ce nettoyage,
les images déjà installées sont réutilisées avec `--pull never` ; les caches sont
déplacés dans `/tmp` en lecture seule. Aucun `npm install` ni mise à jour de lockfile.
Vitest découvre `src/**/*.test.tsx` : même un test utilitaire sans JSX suit cette
convention. Les tests SQL doivent utiliser une base dédiée suffixée `_test` ; ne
jamais activer `RUN_INTEGRATION` sur une base de travail.

Les résultats, défauts préexistants, mesures et prochaines actions sont consignés
dans [l’audit de maintenabilité](AUDIT_MAINTENABILITE.md).

## Inventaire des modules applicatifs et tests frontend

| Fichier | Responsabilité / lecture |
|---|---|
| [backend/app/__init__.py](../backend/app/__init__.py) | Package boundary for SI Études application. |
| [backend/app/audit_schema.py](../backend/app/audit_schema.py) | Read-only inventory. Declared schema is reproducible; --live adds catalog evidence. |
| [backend/app/bootstrap_admin.py](../backend/app/bootstrap_admin.py) | Provision the first application administrator; no password is stored here. |
| [backend/app/core/__init__.py](../backend/app/core/__init__.py) | Package boundary for core. |
| [backend/app/core/auth_router.py](../backend/app/core/auth_router.py) | Expose public OIDC discovery settings; never return credentials or signing secrets. |
| [backend/app/core/config.py](../backend/app/core/config.py) | Validated environment configuration shared by the application and maintenance commands. |
| [backend/app/core/context.py](../backend/app/core/context.py) | Create a request-scoped session and authenticated actor; isolate development role impersonation. |
| [backend/app/core/errors.py](../backend/app/core/errors.py) | Domain failures translated into HTTP responses by the application boundary. |
| [backend/app/core/security.py](../backend/app/core/security.py) | Verify bearer tokens and enforce effective permissions, including serialized write authorization. |
| [backend/app/db/__init__.py](../backend/app/db/__init__.py) | Package boundary for db. |
| [backend/app/db/base.py](../backend/app/db/base.py) | Shared SQLAlchemy declarative metadata used by domain mappings and Alembic. |
| [backend/app/db/models.py](../backend/app/db/models.py) | Import ORM mappings so Alembic sees the full model registry, including otherwise unused imports. |
| [backend/app/db/session.py](../backend/app/db/session.py) | Build the synchronous PostgreSQL engine with bounded connection and statement waits. |
| [backend/app/main.py](../backend/app/main.py) | Assemble FastAPI routers, request error translation and application-owned database resources. |
| [backend/app/modules/__init__.py](../backend/app/modules/__init__.py) | Package boundary for modules. |
| [backend/app/modules/administration/__init__.py](../backend/app/modules/administration/__init__.py) | Package boundary for modules / administration. |
| [backend/app/modules/administration/models.py](../backend/app/modules/administration/models.py) | SQLAlchemy persistence mappings for administration and reference data; schema changes belong in Alembic migrations. |
| [backend/app/modules/administration/repository.py](../backend/app/modules/administration/repository.py) | Database reads and persistence operations for administration and reference data, using the caller-owned session. |
| [backend/app/modules/administration/router.py](../backend/app/modules/administration/router.py) | HTTP routes for administration and reference data; delegate processing to services and preserve response contracts. |
| [backend/app/modules/administration/schemas.py](../backend/app/modules/administration/schemas.py) | Typed request and response contracts for administration and reference data, including boundary validation. |
| [backend/app/modules/administration/service.py](../backend/app/modules/administration/service.py) | Coordinate validation, permissions and domain operations for administration and reference data. |
| [backend/app/modules/clients/__init__.py](../backend/app/modules/clients/__init__.py) | Package boundary for modules / clients. |
| [backend/app/modules/clients/models.py](../backend/app/modules/clients/models.py) | SQLAlchemy persistence mappings for client organizations and external studies; schema changes belong in Alembic migrations. |
| [backend/app/modules/clients/repository.py](../backend/app/modules/clients/repository.py) | Database reads and persistence operations for client organizations and external studies, using the caller-owned session. |
| [backend/app/modules/clients/router.py](../backend/app/modules/clients/router.py) | HTTP routes for client organizations and external studies; delegate processing to services and preserve response contracts. |
| [backend/app/modules/clients/schemas.py](../backend/app/modules/clients/schemas.py) | Typed request and response contracts for client organizations and external studies, including boundary validation. |
| [backend/app/modules/clients/service.py](../backend/app/modules/clients/service.py) | Coordinate validation, permissions and domain operations for client organizations and external studies. |
| [backend/app/modules/clients/transverse_router.py](../backend/app/modules/clients/transverse_router.py) | Read-only cross-organization endpoints for Super Client portfolios, reviews and CSV exports. |
| [backend/app/modules/clients/transverse_schemas.py](../backend/app/modules/clients/transverse_schemas.py) | External cross-organization response contracts, excluding internal resources and workloads. |
| [backend/app/modules/clients/transverse_service.py](../backend/app/modules/clients/transverse_service.py) | Build the Super Client projection and recheck the scope of selected exports and reviews. |
| [backend/app/modules/documents/docx.py](../backend/app/modules/documents/docx.py) | Render a document snapshot as DOCX using the installed local document templates. |
| [backend/app/modules/documents/models.py](../backend/app/modules/documents/models.py) | SQLAlchemy persistence mappings for document reservations, versions and validation; schema changes belong in Alembic migrations. |
| [backend/app/modules/documents/pdf.py](../backend/app/modules/documents/pdf.py) | Render structured document snapshots as PDF with external resource loading restricted. |
| [backend/app/modules/documents/rendering.py](../backend/app/modules/documents/rendering.py) | Common structured presentation used by the PDF and DOCX templates. |
| [backend/app/modules/documents/repository.py](../backend/app/modules/documents/repository.py) | Database reads and persistence operations for document reservations, versions and validation, using the caller-owned session. |
| [backend/app/modules/documents/router.py](../backend/app/modules/documents/router.py) | HTTP routes for document reservations, versions and validation; delegate processing to services and preserve response contracts. |
| [backend/app/modules/documents/schemas.py](../backend/app/modules/documents/schemas.py) | Typed request and response contracts for document reservations, versions and validation, including boundary validation. |
| [backend/app/modules/documents/service.py](../backend/app/modules/documents/service.py) | Coordinate validation, permissions and domain operations for document reservations, versions and validation. |
| [backend/app/modules/exports/formatting.py](../backend/app/modules/exports/formatting.py) | Serialize structured export values into interoperable CSV cells and tables. |
| [backend/app/modules/exports/repository.py](../backend/app/modules/exports/repository.py) | Database reads and persistence operations for permission-scoped data exports, using the caller- owned session. |
| [backend/app/modules/exports/router.py](../backend/app/modules/exports/router.py) | HTTP routes for permission-scoped data exports; delegate processing to services and preserve response contracts. |
| [backend/app/modules/exports/service.py](../backend/app/modules/exports/service.py) | Coordinate validation, permissions and domain operations for permission-scoped data exports. |
| [backend/app/modules/health/__init__.py](../backend/app/modules/health/__init__.py) | Package boundary for modules / health. |
| [backend/app/modules/health/repository.py](../backend/app/modules/health/repository.py) | Database reads and persistence operations for service availability, using the caller-owned session. |
| [backend/app/modules/health/router.py](../backend/app/modules/health/router.py) | HTTP routes for service availability; delegate processing to services and preserve response contracts. |
| [backend/app/modules/health/schemas.py](../backend/app/modules/health/schemas.py) | Typed request and response contracts for service availability, including boundary validation. |
| [backend/app/modules/health/service.py](../backend/app/modules/health/service.py) | Coordinate validation, permissions and domain operations for service availability. |
| [backend/app/modules/planning/assignment.py](../backend/app/modules/planning/assignment.py) | Explainable recommendations; a separate, optimistic-locked human decision. |
| [backend/app/modules/planning/capacity_analysis.py](../backend/app/modules/planning/capacity_analysis.py) | Daily specialty budgets and monthly diagnostics, without persistence. |
| [backend/app/modules/planning/central.py](../backend/app/modules/planning/central.py) | Central portfolio summaries over the shared, filtered reporting data. |
| [backend/app/modules/planning/models.py](../backend/app/modules/planning/models.py) | SQLAlchemy persistence mappings for capacity, workload and reporting; schema changes belong in Alembic migrations. |
| [backend/app/modules/planning/reporting.py](../backend/app/modules/planning/reporting.py) | Live portfolio consultation and the forward workload projection. |
| [backend/app/modules/planning/repository.py](../backend/app/modules/planning/repository.py) | Database reads and persistence operations for capacity, workload and reporting, using the caller-owned session. |
| [backend/app/modules/planning/review.py](../backend/app/modules/planning/review.py) | Validate weekly time-entry reviews within the reviewer’s authorized perimeter. |
| [backend/app/modules/planning/review_repository.py](../backend/app/modules/planning/review_repository.py) | Read and persist weekly review records and the associated time-entry data. |
| [backend/app/modules/planning/router.py](../backend/app/modules/planning/router.py) | HTTP routes for capacity, workload and reporting; delegate processing to services and preserve response contracts. |
| [backend/app/modules/planning/schemas.py](../backend/app/modules/planning/schemas.py) | Typed request and response contracts for capacity, workload and reporting, including boundary validation. |
| [backend/app/modules/planning/service.py](../backend/app/modules/planning/service.py) | Coordinate validation, permissions and domain operations for capacity, workload and reporting. |
| [backend/app/modules/planning/simulation_allocation.py](../backend/app/modules/planning/simulation_allocation.py) | Monthly, read-only priority allocation. Never changes workforce capacity. |
| [backend/app/modules/planning/site_assignment.py](../backend/app/modules/planning/site_assignment.py) | Read-only comparison of sites for a new study's specialty demand. |
| [backend/app/modules/planning/workforce.py](../backend/app/modules/planning/workforce.py) | Manage scoped monthly availability, daily limits and specialty shares for team members. |
| [backend/app/modules/sites/__init__.py](../backend/app/modules/sites/__init__.py) | Package boundary for modules / sites. |
| [backend/app/modules/sites/models.py](../backend/app/modules/sites/models.py) | SQLAlchemy persistence mappings for sites and sections; schema changes belong in Alembic migrations. |
| [backend/app/modules/studies/distribution.py](../backend/app/modules/studies/distribution.py) | Validate specialty shares and derive the fraction of study workload assigned to each specialty. |
| [backend/app/modules/studies/lifecycle.py](../backend/app/modules/studies/lifecycle.py) | Single lifecycle calculation, including time-dependent replanning. |
| [backend/app/modules/studies/models.py](../backend/app/modules/studies/models.py) | SQLAlchemy persistence mappings for studies, assignments and planning; schema changes belong in Alembic migrations. |
| [backend/app/modules/studies/nature.py](../backend/app/modules/studies/nature.py) | Single business classification of study nature, shared by validation and persistence. |
| [backend/app/modules/studies/options.py](../backend/app/modules/studies/options.py) | Build study-form reference choices restricted to the actor’s authorized scope. |
| [backend/app/modules/studies/repository.py](../backend/app/modules/studies/repository.py) | Database reads and persistence operations for studies, assignments and planning, using the caller-owned session. |
| [backend/app/modules/studies/router.py](../backend/app/modules/studies/router.py) | HTTP routes for studies, assignments and planning; delegate processing to services and preserve response contracts. |
| [backend/app/modules/studies/schemas.py](../backend/app/modules/studies/schemas.py) | Typed request and response contracts for studies, assignments and planning, including boundary validation. |
| [backend/app/modules/studies/service.py](../backend/app/modules/studies/service.py) | Coordinate validation, permissions and domain operations for studies, assignments and planning. |
| [backend/app/modules/studies/workflow.py](../backend/app/modules/studies/workflow.py) | Authoritative study proposal, review and transfer workflow. |
| [backend/app/modules/time_tracking/models.py](../backend/app/modules/time_tracking/models.py) | SQLAlchemy persistence mappings for activity categories and time entries; schema changes belong in Alembic migrations. |
| [backend/app/modules/time_tracking/repository.py](../backend/app/modules/time_tracking/repository.py) | Database reads and persistence operations for activity categories and time entries, using the caller-owned session. |
| [backend/app/modules/time_tracking/router.py](../backend/app/modules/time_tracking/router.py) | HTTP routes for activity categories and time entries; delegate processing to services and preserve response contracts. |
| [backend/app/modules/time_tracking/schemas.py](../backend/app/modules/time_tracking/schemas.py) | Typed request and response contracts for activity categories and time entries, including boundary validation. |
| [backend/app/modules/time_tracking/service.py](../backend/app/modules/time_tracking/service.py) | Coordinate validation, permissions and domain operations for activity categories and time entries. |
| [backend/app/modules/time_tracking/weekly.py](../backend/app/modules/time_tracking/weekly.py) | Personal weekly grid: atomic edits, with optimistic concurrency control. |
| [backend/app/modules/users/__init__.py](../backend/app/modules/users/__init__.py) | Package boundary for modules / users. |
| [backend/app/modules/users/bootstrap.py](../backend/app/modules/users/bootstrap.py) | Create the first administrator under the same identity and write-lock rules as user management. |
| [backend/app/modules/users/models.py](../backend/app/modules/users/models.py) | SQLAlchemy persistence mappings for users, roles and permissions; schema changes belong in Alembic migrations. |
| [backend/app/modules/users/repository.py](../backend/app/modules/users/repository.py) | Database reads and persistence operations for users, roles and permissions, using the caller- owned session. |
| [backend/app/modules/users/router.py](../backend/app/modules/users/router.py) | HTTP routes for users, roles and permissions; delegate processing to services and preserve response contracts. |
| [backend/app/modules/users/schemas.py](../backend/app/modules/users/schemas.py) | Typed request and response contracts for users, roles and permissions, including boundary validation. |
| [backend/app/modules/users/service.py](../backend/app/modules/users/service.py) | Coordinate validation, permissions and domain operations for users, roles and permissions. |
| [backend/app/modules/vehicle_parks/__init__.py](../backend/app/modules/vehicle_parks/__init__.py) | Package boundary for modules / vehicle_parks. |
| [backend/app/modules/vehicle_parks/models.py](../backend/app/modules/vehicle_parks/models.py) | SQLAlchemy persistence mappings for vehicle parks and their priority; schema changes belong in Alembic migrations. |
| [backend/app/rebalance_working.py](../backend/app/rebalance_working.py) | Reschedule the working dataset against real monthly specialty budgets. |
| [backend/app/seed_clients.py](../backend/app/seed_clients.py) | Synthetic Client fixtures, only through the development administrator workflow. |
| [backend/app/seed_demo.py](../backend/app/seed_demo.py) | Données synthétiques pour le compte administrateur en développement. |
| [backend/app/seed_working.py](../backend/app/seed_working.py) | Replace development business data with a synthetic automotive portfolio. |
| [frontend/src/admin/ActiveFilters.tsx](../frontend/src/admin/ActiveFilters.tsx) | Display applied study filters and their individual reset actions. |
| [frontend/src/admin/AdminLayout.tsx](../frontend/src/admin/AdminLayout.tsx) | Resolve effective permissions and expose the matching workspace navigation and role- test controls. |
| [frontend/src/admin/Administration.test.tsx](../frontend/src/admin/Administration.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/AssignmentWorkspace.test.tsx](../frontend/src/admin/AssignmentWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/AssignmentWorkspace.tsx](../frontend/src/admin/AssignmentWorkspace.tsx) | Simulate local RP assignment and carry the selected need into the study creation form. |
| [frontend/src/admin/AuditPage.tsx](../frontend/src/admin/AuditPage.tsx) | Browse paginated audit events without exposing editing actions. |
| [frontend/src/admin/CapacityMonths.tsx](../frontend/src/admin/CapacityMonths.tsx) | Edit monthly availability percentages while keeping the daily-hour limit distinct. |
| [frontend/src/admin/CentralStudyValidation.test.tsx](../frontend/src/admin/CentralStudyValidation.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/CentralStudyValidation.tsx](../frontend/src/admin/CentralStudyValidation.tsx) | Collect site and study nature before confirming central study validation. |
| [frontend/src/admin/CentralSummary.tsx](../frontend/src/admin/CentralSummary.tsx) | Present central portfolio counters and consolidated study indicators. |
| [frontend/src/admin/CentralWorkspace.test.tsx](../frontend/src/admin/CentralWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/ClientOrganizationLink.tsx](../frontend/src/admin/ClientOrganizationLink.tsx) | Manage the authorized association between a study and a client organization. |
| [frontend/src/admin/ClientWorkspace.test.tsx](../frontend/src/admin/ClientWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/ClientWorkspace.tsx](../frontend/src/admin/ClientWorkspace.tsx) | Present the external client portfolio, intake form and study details without internal workload fields. |
| [frontend/src/admin/DataTable.tsx](../frontend/src/admin/DataTable.tsx) | Shared paginated reference-data table with consistent result counts and accessible captions. |
| [frontend/src/admin/DocumentContentEditor.tsx](../frontend/src/admin/DocumentContentEditor.tsx) | Edit structured document sections while preserving their typed generation format. |
| [frontend/src/admin/DocumentWorkspace.test.tsx](../frontend/src/admin/DocumentWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/DocumentWorkspace.tsx](../frontend/src/admin/DocumentWorkspace.tsx) | Coordinate document reservations, drafts, versions, review actions and generated downloads. |
| [frontend/src/admin/ExportActions.test.tsx](../frontend/src/admin/ExportActions.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/ExportActions.tsx](../frontend/src/admin/ExportActions.tsx) | Generate full-scope or filtered exports; keep authorization and export contents on the server. |
| [frontend/src/admin/ExportWorkspace.tsx](../frontend/src/admin/ExportWorkspace.tsx) | Expose authorized export controls as a dedicated workspace. |
| [frontend/src/admin/LoadHeatmap.test.tsx](../frontend/src/admin/LoadHeatmap.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/LoadHeatmap.tsx](../frontend/src/admin/LoadHeatmap.tsx) | Compare monthly site/specialty workloads and open the selected cell’s chart and contributing studies. |
| [frontend/src/admin/LocalWorkspace.test.tsx](../frontend/src/admin/LocalWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/LocalWorkspace.tsx](../frontend/src/admin/LocalWorkspace.tsx) | Organize local pilot and section-chief views using their distinct effective permissions. |
| [frontend/src/admin/ProjectWorkspace.tsx](../frontend/src/admin/ProjectWorkspace.tsx) | Combine the RP portfolio, weekly time-entry grid and activity history. |
| [frontend/src/admin/ReferencePage.tsx](../frontend/src/admin/ReferencePage.tsx) | Render administration forms and lists from the selected reference resource configuration. |
| [frontend/src/admin/ReportWorkspace.tsx](../frontend/src/admin/ReportWorkspace.tsx) | Coordinate study filters, portfolio and workload views using permission-scoped server projections. |
| [frontend/src/admin/SimulationComparison.test.tsx](../frontend/src/admin/SimulationComparison.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/SimulationComparison.tsx](../frontend/src/admin/SimulationComparison.tsx) | Render comparable monthly site trajectories with shared scales and tabular alternatives. |
| [frontend/src/admin/SimulationDisplacements.test.tsx](../frontend/src/admin/SimulationDisplacements.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/SimulationDisplacements.tsx](../frontend/src/admin/SimulationDisplacements.tsx) | Explain displaced hours and revised completion dates by study and specialty. |
| [frontend/src/admin/SimulationResults.test.tsx](../frontend/src/admin/SimulationResults.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/SimulationResults.tsx](../frontend/src/admin/SimulationResults.tsx) | Coordinate site selection, monthly simulation details and the contributing studies. |
| [frontend/src/admin/SiteAssignmentWorkspace.test.tsx](../frontend/src/admin/SiteAssignmentWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/SiteAssignmentWorkspace.tsx](../frontend/src/admin/SiteAssignmentWorkspace.tsx) | Collect an unsaved study need and request read-only site comparison simulations. |
| [frontend/src/admin/StudyDistribution.test.tsx](../frontend/src/admin/StudyDistribution.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyDistribution.tsx](../frontend/src/admin/StudyDistribution.tsx) | Edit the study’s specialty percentages and submit them through the authorized API. |
| [frontend/src/admin/StudyForm.tsx](../frontend/src/admin/StudyForm.tsx) | Shared study intake form configured by profile; planning and assignment retain separate workflows. |
| [frontend/src/admin/StudyList.test.tsx](../frontend/src/admin/StudyList.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyList.tsx](../frontend/src/admin/StudyList.tsx) | Shared portfolio table with cumulative filters and sorts, profile-specific columns and pagination. |
| [frontend/src/admin/StudyOverview.test.tsx](../frontend/src/admin/StudyOverview.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyOverview.tsx](../frontend/src/admin/StudyOverview.tsx) | Present study facts and workload graphics without recalculating authoritative lifecycle rules. |
| [frontend/src/admin/StudyPlanningHistory.test.tsx](../frontend/src/admin/StudyPlanningHistory.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyPlanningHistory.tsx](../frontend/src/admin/StudyPlanningHistory.tsx) | Present planning indices, review history and documented site transfers. |
| [frontend/src/admin/StudyReviewWorkflow.test.tsx](../frontend/src/admin/StudyReviewWorkflow.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyReviewWorkflow.tsx](../frontend/src/admin/StudyReviewWorkflow.tsx) | Expose the server-provided proposal/review actions and their contextual confirmation fields. |
| [frontend/src/admin/StudyWorkflow.test.tsx](../frontend/src/admin/StudyWorkflow.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/StudyWorkflow.tsx](../frontend/src/admin/StudyWorkflow.tsx) | Present lifecycle controls and delegate all transition validation to the server. |
| [frontend/src/admin/SuperClientWorkspace.test.tsx](../frontend/src/admin/SuperClientWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/SuperClientWorkspace.tsx](../frontend/src/admin/SuperClientWorkspace.tsx) | Read-only multi-organization portfolio, external export and review preparation. |
| [frontend/src/admin/UserPage.tsx](../frontend/src/admin/UserPage.tsx) | Manage user profiles and authorized organizational associations through administration endpoints. |
| [frontend/src/admin/WeeklyReviewWorkspace.test.tsx](../frontend/src/admin/WeeklyReviewWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/WeeklyReviewWorkspace.tsx](../frontend/src/admin/WeeklyReviewWorkspace.tsx) | Review weekly RP time entries within the local reviewer’s authorized scope. |
| [frontend/src/admin/WorkforceWorkspace.tsx](../frontend/src/admin/WorkforceWorkspace.tsx) | Edit the permitted team’s monthly capacity, daily-hour limits and specialty allocations. |
| [frontend/src/admin/api.test.tsx](../frontend/src/admin/api.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/api.ts](../frontend/src/admin/api.ts) | Authenticated JSON and binary request hooks plus paginated reference loading. |
| [frontend/src/admin/clientConstants.ts](../frontend/src/admin/clientConstants.ts) | Shared client-form defaults and external study classification choices. |
| [frontend/src/admin/documentContent.ts](../frontend/src/admin/documentContent.ts) | Typed structured document content and blank draft initialization. |
| [frontend/src/admin/dsfr-audit.test.tsx](../frontend/src/admin/dsfr-audit.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/formatHours.ts](../frontend/src/admin/formatHours.ts) | Format workload amounts consistently without changing their underlying values. |
| [frontend/src/admin/project/ActivityHistory.tsx](../frontend/src/admin/project/ActivityHistory.tsx) | Browse the RP’s recorded activity and aggregate totals for the selected period. |
| [frontend/src/admin/project/ProjectWorkspace.test.tsx](../frontend/src/admin/project/ProjectWorkspace.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/project/StudyPortfolio.tsx](../frontend/src/admin/project/StudyPortfolio.tsx) | Open RP study sheets and planning actions from the assigned-study portfolio. |
| [frontend/src/admin/project/WeeklyGrid.tsx](../frontend/src/admin/project/WeeklyGrid.tsx) | Edit Monday–Friday activity cells and save the complete week with concurrency checks. |
| [frontend/src/admin/project/types.ts](../frontend/src/admin/project/types.ts) | Contracts for weekly time entries and the RP dashboard projection. |
| [frontend/src/admin/review/ReviewPrint.tsx](../frontend/src/admin/review/ReviewPrint.tsx) | Render a non-interactive external review and selected study annexes for printing. |
| [frontend/src/admin/review/ReviewStudyPanel.tsx](../frontend/src/admin/review/ReviewStudyPanel.tsx) | Show the external study detail inside the dedicated Super Client review flow. |
| [frontend/src/admin/review/SuperClientReview.test.tsx](../frontend/src/admin/review/SuperClientReview.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/review/SuperClientReview.tsx](../frontend/src/admin/review/SuperClientReview.tsx) | Prepare a printable external review while retaining the selected studies and view options. |
| [frontend/src/admin/review/reviewPrint.css](../frontend/src/admin/review/reviewPrint.css) | Styles de composition et de présentation du SI. |
| [frontend/src/admin/studyFormData.ts](../frontend/src/admin/studyFormData.ts) | Shared study form types, defaults and reference-data preparation. |
| [frontend/src/admin/studyViews/DateFilterFields.tsx](../frontend/src/admin/studyViews/DateFilterFields.tsx) | Edit relative and absolute deadline filters using the shared temporal filter contract. |
| [frontend/src/admin/studyViews/FilterMenu.tsx](../frontend/src/admin/studyViews/FilterMenu.tsx) | Column-header popup coordinating filter selection and multi-column sort controls. |
| [frontend/src/admin/studyViews/MonthWindow.tsx](../frontend/src/admin/studyViews/MonthWindow.tsx) | Select displayed workload months independently from study deadline filters. |
| [frontend/src/admin/studyViews/PlanFilters.tsx](../frontend/src/admin/studyViews/PlanFilters.tsx) | Compose the workload-plan filters from the same column configuration as the portfolio. |
| [frontend/src/admin/studyViews/config.ts](../frontend/src/admin/studyViews/config.ts) | Define permitted portfolio columns and filter behavior for each supported user profile. |
| [frontend/src/admin/studyViews/monthRange.ts](../frontend/src/admin/studyViews/monthRange.ts) | Build the displayed monthly window without changing the plan’s underlying horizon. |
| [frontend/src/admin/studyViews/temporal.test.tsx](../frontend/src/admin/studyViews/temporal.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/admin/studyViews/temporal.ts](../frontend/src/admin/studyViews/temporal.ts) | Interpret portfolio deadline filters consistently for absent dates and period boundaries. |
| [frontend/src/admin/superClientReviewData.ts](../frontend/src/admin/superClientReviewData.ts) | Derive external review categories and printable selections from client-visible study fields. |
| [frontend/src/admin/types.ts](../frontend/src/admin/types.ts) | Shared frontend contracts for administration, studies and reporting responses. |
| [frontend/src/api/client.test.tsx](../frontend/src/api/client.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/api/client.ts](../frontend/src/api/client.ts) | HTTP response/error boundary for authenticated JSON and binary requests. |
| [frontend/src/api/download.test.tsx](../frontend/src/api/download.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/api/download.ts](../frontend/src/api/download.ts) | Downloads a generated file without retaining its temporary DOM node or Blob URL. |
| [frontend/src/api/health.ts](../frontend/src/api/health.ts) | Read and validate service availability with cancellation support. |
| [frontend/src/app/providers.tsx](../frontend/src/app/providers.tsx) | Install the shared query client and visual theme around the application. |
| [frontend/src/app/router.tsx](../frontend/src/app/router.tsx) | Declare public and authenticated application routes without duplicating workspace implementations. |
| [frontend/src/app/theme.ts](../frontend/src/app/theme.ts) | Central MUI theme aligned with the locally installed DSFR typography and color tokens. |
| [frontend/src/auth/AuthProvider.tsx](../frontend/src/auth/AuthProvider.tsx) | Own the OIDC session, event subscriptions and query-cache isolation when identities or test roles change. |
| [frontend/src/auth/CallbackPage.tsx](../frontend/src/auth/CallbackPage.tsx) | Complete the OIDC redirect and report callback failures without exposing token details. |
| [frontend/src/auth/context.ts](../frontend/src/auth/context.ts) | Typed authentication context shared by route guards and API hooks. |
| [frontend/src/config/env.ts](../frontend/src/config/env.ts) | Resolve the public API base URL; frontend environment values must never contain secrets. |
| [frontend/src/design-system/SiteFrame.tsx](../frontend/src/design-system/SiteFrame.tsx) | Shared DSFR page frame: skip links, service identity, main content and institutional footer. |
| [frontend/src/design-system/WorkspaceNavigation.test.tsx](../frontend/src/design-system/WorkspaceNavigation.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/design-system/WorkspaceNavigation.tsx](../frontend/src/design-system/WorkspaceNavigation.tsx) | Shared responsive workspace navigation with active routes and keyboard-operable groups. |
| [frontend/src/design-system/charts/ChartFrame.tsx](../frontend/src/design-system/charts/ChartFrame.tsx) | Accessible chart framing, legends and navigation to the equivalent data table. |
| [frontend/src/design-system/charts/charts.test.tsx](../frontend/src/design-system/charts/charts.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/design-system/charts/palette.ts](../frontend/src/design-system/charts/palette.ts) | Official DSFR 1.15.3 light palette; the application fixes the light scheme. |
| [frontend/src/design-system/components/Badge.tsx](../frontend/src/design-system/components/Badge.tsx) | Non-interactive status labels using DSFR semantic variants. |
| [frontend/src/design-system/components/Button.tsx](../frontend/src/design-system/components/Button.tsx) | Typed DSFR action button variants preserving native button semantics. |
| [frontend/src/design-system/components/Checkbox.tsx](../frontend/src/design-system/components/Checkbox.tsx) | Controlled DSFR checkbox with explicit label and optional supporting text. |
| [frontend/src/design-system/components/DetailView.tsx](../frontend/src/design-system/components/DetailView.tsx) | Show contextual detail panels by default and dedicated pages for printable reviews. |
| [frontend/src/design-system/components/Field.tsx](../frontend/src/design-system/components/Field.tsx) | Shared labeled DSFR input and select fields with linked hints and validation messages. |
| [frontend/src/design-system/components/Message.tsx](../frontend/src/design-system/components/Message.tsx) | Shared information, success, warning and error messages with appropriate announcement semantics. |
| [frontend/src/design-system/components/Modal.tsx](../frontend/src/design-system/components/Modal.tsx) | Compose DSFR modal markup with MUI focus confinement, portals and focus restoration. |
| [frontend/src/design-system/components/Pagination.tsx](../frontend/src/design-system/components/Pagination.tsx) | Controlled DSFR pagination with bounded page links and current-page identification. |
| [frontend/src/design-system/components/Table.tsx](../frontend/src/design-system/components/Table.tsx) | Accessible DSFR table wrapper with caption and horizontal overflow support. |
| [frontend/src/design-system/components/Tabs.tsx](../frontend/src/design-system/components/Tabs.tsx) | Controlled DSFR tabs with associated panels and keyboard navigation. |
| [frontend/src/design-system/components/Tag.tsx](../frontend/src/design-system/components/Tag.tsx) | Interactive DSFR selection/filter tags, distinct from non-interactive status badges. |
| [frontend/src/design-system/components/contracts.test.tsx](../frontend/src/design-system/components/contracts.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/design-system/components/index.ts](../frontend/src/design-system/components/index.ts) | Public exports of the shared DSFR component contracts. |
| [frontend/src/design-system/detail-view.test.tsx](../frontend/src/design-system/detail-view.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/design-system/dsfr.css](../frontend/src/design-system/dsfr.css) | DSFR is imported first, unmodified. These rules concern application layout only. |
| [frontend/src/design-system/navigation-pagination.test.tsx](../frontend/src/design-system/navigation-pagination.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/main.tsx](../frontend/src/main.tsx) | Mount the React application and its global providers and styles. |
| [frontend/src/pages/HomePage.test.tsx](../frontend/src/pages/HomePage.test.tsx) | Tests de régression ; les intitulés des cas décrivent les interactions et contrats vérifiés. |
| [frontend/src/pages/HomePage.tsx](../frontend/src/pages/HomePage.tsx) | Present the service entry point and API availability feedback. |
| [frontend/src/pages/NotFoundPage.tsx](../frontend/src/pages/NotFoundPage.tsx) | Show the unknown-route state and a route back to the service. |
| [frontend/src/test/setup.ts](../frontend/src/test/setup.ts) | Reset rendered React trees and stubbed globals between frontend tests. |
| [frontend/src/vite-env.d.ts](../frontend/src/vite-env.d.ts) | Déclarations de types de l’environnement Vite. |
