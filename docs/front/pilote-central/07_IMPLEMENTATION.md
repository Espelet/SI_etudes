# 7. Traçabilité vers l'implémentation React

Ce document relie les [parcours](02_PARCOURS.md) aux modules existants. Il
décrit le POC au 29 septembre 2026 ; il ne propose pas de refonte technique.
Les [contrats API et permissions](../../PERMISSIONS.md) restent définis côté
backend.

| Parcours | Écrans et composants React | Données et actions principales |
|---|---|---|
| P1 — Qualifier | `LocalWorkspace`, `ReportWorkspace`, `StudyList`, `StudyOverview`, `CentralStudyValidation`, `StudyReviewWorkflow` | `/planning/central/overview`, `/studies/{id}`, actions de cycle et de workflow ; options de création/filtre bornées au droit |
| P2 — Diagnostiquer | `ReportWorkspace`, `PlanFilters`, `MonthWindow`, `LoadHeatmap`, `CentralIndicators`, `IndicatorTrajectory` | `/planning/central/load-plan`, `/planning/filter-options` ; cellule site/spécialité/mois et études contributrices |
| P3 — Simuler | `SiteAssignmentWorkspace`, `SimulationResults`, `SimulationComparison`, `SimulationDisplacements` | `POST /planning/central/site-preview` ; résultat consultatif conservé dans l'état de l'écran |
| P4 — Exporter | `ExportWorkspace` | Routes d'export autorisées et téléchargement CSV |

[`studyViews/config.ts`](../../../frontend/src/admin/studyViews/config.ts)
configure les colonnes et filtres selon le profil. `StudyList`, `StudyForm`
et `StudyOverview` servent aussi aux autres espaces avec une projection de
données différente. `DetailView` et les composants de
[`design-system`](../../../frontend/src/design-system/) portent les
interactions communes. Les filtres de portefeuille sont appliqués à la liste
autorisée ; les filtres du plan sont aussi transmis aux projections serveur.

La chaîne à préserver lors d'un changement est :

```text
CDCF et permission
  → tâche / écran / état décrits dans ce dossier
  → composant configuré pour le profil
  → appel API et réponse autorisée
  → scénario de recette du même identifiant PC-Fxx
```

Avant de modifier un écran partagé, vérifier les variantes RP, local, chef de
section, Client et Super Client. Une capacité ou un commentaire interne ne
doit pas apparaître dans la réponse externe simplement parce qu'un composant
est commun. Les erreurs, valeurs absentes et chargements font partie du même
parcours que le cas nominal.
