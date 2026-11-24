# 4. Règles de présentation et composants

La [présentation DSFR](../DESIGN_SYSTEM.md), les
[contrats React communs](../DSFR_COMPOSANTS.md) et
[l'audit](../AUDIT_DSFR.md) sont les sources pour les composants. Le POC
combine des structures DSFR et des widgets métier encore portés par MUI ;
aucune conformité exhaustive n'est présumée. Les variantes ci-dessous
décrivent leur usage pour le pilote central.

| Élément des wireframes | Composant commun / règle | Où il apparaît |
|---|---|---|
| Navigation et onglets | `WorkspaceNavigation` et `Tabs` ; état actif et ordre cohérent | Pilotage, simulation, exports |
| Portefeuille | `StudyList` et tableau DSFR ; un seul bouton d'en-tête par colonne, résultat filtré et pagination | Liste centrale et études du détail mensuel |
| Filtres | `FilterMenu`, `PlanFilters`, `DateFilterFields`, `MonthWindow` ; choix multiples, critères actifs retirable | Portefeuille, plan, indicateurs |
| Panneau de détail | `DetailView` ; titre de l'étude dans le contenu, retour au contexte | Fiche, cellule de chaleur, résultat simulé |
| Informations de statut | Badges et alertes avec texte lisible ; la couleur ne porte pas seule le sens | Liste, fiche, diagnostic |
| Carte de chaleur | `LoadHeatmap`, légende et valeur en cellule ; clavier et état « sans capacité » | Plan de charges |
| Graphiques et indicateurs | `ChartFrame`, `DecisionGraphic`, `IndicatorTrajectory` ; titre, unité, mois, source et alternative tabulaire | Plan, indicateur, simulation |
| Formulaire et confirmation | Champs communs DSFR et messages ; confirmation explicite des conséquences | Validation d'étude et changement de site |

## Règles métier visibles

- Conserver les libellés **Statut**, **Date souhaitée**, **Date planifiée**,
  **Échéance communiquée**, **Charge**, **Capacité/MACAP**, **Reste à charge**
  selon la donnée réellement présentée. Ne pas appeler « charge mensuelle »
  un reste global de l'étude.
- Montrer les priorités P0 avant P1 avant P2, d'abord pour le parc, ensuite
  pour l'étude, dans les listes de discussion de surcharge. Le libellé de
  parc comprend sa priorité dans les choix de filtre.
- Afficher l'effectif et la période d'un pourcentage. Un portefeuille vide
  indique « — » plutôt qu'un taux de réussite à zéro.
- Sur la carte, le gradient couleur couvre 0 à 100 % ; le texte conserve le
  taux réel au-delà. Distinguer « absence de donnée » de « charge nulle ».
- Les détails repliés restent accessibles au clavier et au lecteur d'écran.
  Le graphique et sa table alternative décrivent les mêmes séries.
- Les libellés et options d'un filtre suivent les données du périmètre
  autorisé. L'UI n'accorde pas un droit : le backend vérifie chaque action.

Les noms de composants renvoient à
[`frontend/src/admin`](../../../frontend/src/admin/) et
[`frontend/src/design-system`](../../../frontend/src/design-system/).
Toute nouvelle variante doit être réutilisable par les autres profils lorsque
leur tâche est identique, avec une configuration de colonnes ou d'actions
explicite plutôt qu'une copie de l'écran.
