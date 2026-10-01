# Filtres communs des portefeuilles et plans de charges

> Document évolutif : la description initiale de la sélection unique dans le
> plan a été remplacée par les choix multiples. Les règles actuelles sont
> précisées dans les [indicateurs centraux](INDICATEURS_CENTRAUX.md#évolution--synthèse-graphique-et-choix-multiples)
> et le [dossier pilote central](pilote-central/README.md).

## Organisation retenue

Les en-têtes du portefeuille portent les tris cumulés et les boutons « Filtrer ».
Les champs s’ouvrent au clic ; les critères actifs apparaissent en pastilles sous
le titre du tableau, avec suppression individuelle et réinitialisation globale.
Les champs priorité et statut sont séparés. La colonne Alertes est supprimée.
Le parc et la nature possèdent leurs propres filtres. Les critères secondaires
(interlocuteurs, section, responsable, budget selon profil) sont regroupés dans
« Autres critères ». Le portefeuille RP n’a plus de seconde barre de filtres.

Les filtres sont appliqués avant le tri puis la pagination. Les valeurs d’une
même colonne sont alternatives ; les colonnes se cumulent. Les tris conservent
l’ordre des clics ; les valeurs numériques sont comparées comme des nombres.
Les options proviennent des lignes autorisées par le serveur. Le portefeuille
local couvre toutes les études de son périmètre ; les dates de consultation
locales concernent les indicateurs de période, pas l’inclusion dans le portefeuille.

## Échéances

Choix de la date : date affichée (confirmée sinon souhaitée), date souhaitée,
ou date planifiée ; le Client remplace cette dernière par l’échéance communiquée.
Aucune date interne non publiée n’est récupérée pour le Client.

- Année ou mois civil complet, années bissextiles comprises.
- Avant/après une date : bornes strictes, date saisie exclue.
- Entre deux dates : bornes incluses, intervalle inversé refusé.
- 30 prochains jours : aujourd’hui et les 29 jours suivants.
- Dates dépassées : avant aujourd’hui ; ne signifie pas nécessairement étude en retard.
- Sans date renseignée : permet notamment d’isoler les études sans date planifiée
  ou sans échéance communiquée. Une date souhaitée ne masque pas cette absence.

Le filtre est appliqué explicitement par « Appliquer ». La date choisie sert
aussi à l’affichage et au tri de la colonne Échéance.

## Plan de charges

Décision utilisateur : deux commandes distinctes.

1. « Études prises en compte » : filtres métier et échéance des études. Le backend
   recalcule la charge du périmètre retenu. Les options site/section/personne
   proviennent du périmètre autorisé. Les différents critères se cumulent ; les
   sélecteurs de référence du plan gardent une valeur par critère.
2. « Mois affichés » : fenêtre visuelle de 1 à 18 mois consécutifs, à partir du mois
   courant ou d’un mois ultérieur. Elle cadre carte de chaleur, histogramme et
   tableau mensuel sans modifier études, planification ni charges calculées.

Les répartitions globales par parc/nature et les capacités individuelles sont
explicitement annoncées sur l’horizon complet. Le changement de fenêtre ne les
présente pas comme des totaux de la seule fenêtre. La liste locale d’études en
bas du plan est retirée afin d’éviter un second filtrage indépendant du graphique.

## Configuration et fichiers

`frontend/src/admin/studyViews/config.ts` définit les colonnes, critères secondaires,
libellés et filtres de plan par profil Client, RP, local et central. ADMIN réutilise
la vue centrale ; le chef de section réutilise la vue locale avec son périmètre
serveur. Cette configuration pilote l’affichage et ne confère aucun droit.

`FilterMenu`, `DateFilterFields`, `PlanFilters` et `MonthWindow` portent les commandes
communes. `temporal.ts` et `monthRange.ts` portent les calculs purs. `StudyList`,
`ReportWorkspace`, `CentralSummary`, `LoadHeatmap`, `ClientWorkspace` et
`project/StudyPortfolio` utilisent ces éléments. Création et fiche restent les
composants déjà communs StudyForm et StudyOverview.

Le backend `planning/reporting.py` ajoute `deadline_basis` et `due_missing` aux
critères existants `due_after/due_before`. Aucune migration ni modification du jeu
de données. Les contrôles d’accès restent inchangés.

## Améliorations proposées pour une suite

- Vues favorites personnelles : nommer et restaurer un ensemble de filtres et tris.
- Comparaison « souhaitée / planifiée » : isoler directement les engagements qui
  dépassent le besoin, avec l’écart en jours.
- Partage d’une vue par lien, en recalculant systématiquement le périmètre du destinataire.

Ces trois compléments ne sont pas implémentés dans cette correction.

## Recette réalisée

- Frontend : 70 tests réussis, typage TypeScript, lint et build de production réussis.
- Backend : 6 tests ciblés réussis (filtres temporels, périmètres Client et central),
  contrôles Ruff et mypy réussis sur les éléments vérifiés.
- Chromium : 2 parcours E2E réussis, exécutés séquentiellement pour éviter la
  concurrence de préparation des données de démonstration.
- Vérifications : absence de colonne Alertes, séparation priorité/statut, filtre
  annuel réinitialisable, requête serveur sur l’échéance souhaitée et changement
  de fenêtre mensuelle conservant le filtre d’études.
- Tests de calcul : mois bissextiles, bornes strictes avant/après, intervalle
  inclusif, absence d’échéance et sélection de la date utilisée.

La recette navigateur utilise une base isolée. Aucun changement de schéma ou
réinitialisation des données de l’application n’est nécessaire.


## Complément — menu unique et classement

Le libellé de colonne devient le bouton qui ouvre filtres, tri croissant,
tri décroissant et retrait du tri. Le numéro et la flèche sur l’en-tête indiquent
la place dans les tris cumulés. Aucun deuxième bouton « Filtrer » n’est affiché.
Les filtres actifs restent visibles et supprimables dans le bandeau.
Le plan partage ces commandes et son détail d’études réutilise `StudyList`,
avec les priorités parc/étude en ordre initial. Filtrer ce détail cadre seulement
la liste consultée ; les critères du plan restent ceux du bandeau du plan.

La configuration `studyViews` ordonne les colonnes internes : Statut, Étude, Parc,
Nature, Priorité, Échéance, Charge, Site, Spécialités. Le Client garde les six
premières, sans ouverture de droits internes. Les données RP incluent désormais
la nature et la priorité du parc en plus du site et des spécialités déjà autorisés.
La nature est obligatoire dans le formulaire commun ; les booléens historiques
RAC/Innovation sont retirés de tous les critères.

Recette du complément : 70 tests frontend, 13 tests backend ciblés, typage,
lint et build réussis. Les tests de migration couvrent aussi une étude portant
des anciens indicateurs contradictoires avec sa nature : la nature est conservée,
les indicateurs sont archivés et restaurables. Voir ADR 0009.
Deux parcours Chromium supplémentaires réussis : dépôt Client avec nature et
validation centrale ; menus du portefeuille et fenêtre mensuelle indépendante.
L’application a été reconstruite ; une sauvegarde locale précède la migration.

## Revue Super Client

Le profil de tableau `review` ajoute deux colonnes temporelles indépendantes
(date souhaitée et échéance communiquée), un écart en jours trié numériquement
et une dernière communication triée par date de publication. Les compteurs de
revue filtrent ses lignes sans réinitialiser les filtres de colonnes. Le callback
de lignes visibles expose toute la vue filtrée et triée avant pagination pour
l'impression ; aucune étude hors sélection n'y entre. Voir BATCH_13.md.
