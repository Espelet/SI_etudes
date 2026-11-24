# Espace Responsable de projet

Refonte validée par l’utilisateur : trois sous-onglets, sans modification des rôles
ni des règles de périmètre. Le chef de section conserve l’accès à son activité RP,
avec les restrictions de section existantes. Aucun batch supplémentaire engagé.

## Organisation

- **Mon pointage**, ouvert par défaut : semaine choisie par une date, normalisée au
  lundi ; navigation précédent/suivant et retour à la semaine courante. Cinq colonnes
  lundi–vendredi, groupes études et activités hors étude, totaux par jour en pied
  fixe et total par ligne. Première colonne fixe et défilement horizontal sur mobile.
  Les études peuvent être ajoutées depuis le portefeuille. Les lignes déjà pointées
  apparaissent automatiquement, y compris les anciennes affectations en lecture seule.
- **Mes études** : tableau compact, recherche référence/intitulé, filtres parc/statut,
  tri par échéance, référence ou reste à charge. Fiche latérale : informations générales,
  planning/charges, spécialités et répartition. Action « Pointer cette étude ».
- **Mon activité** : mois courant par défaut ou tout l’historique ; répartition des
  heures par activité et historique paginé, avec correction individuelle conservée.

## Pointage

La saisie accepte le point ou la virgule, avec deux décimales maximum. Les calculs
frontend utilisent des centièmes d’heure ; 7,6 h correspond à 7 h 36. Le plafond
journalier vient du profil réel et ne dépend pas du pourcentage capacitaire mensuel.
Une journée sous le plafond n’est pas signalée comme incomplète. Les jours futurs
sont désactivés et refusés côté serveur.

« Enregistrer les modifications » enregistre toutes les cellules modifiées dans une
transaction. Une cellule vide ou à zéro retire ses pointages, avec audit. Les saisies
multiples existantes sont additionnées à l’affichage ; leurs identifiants et fragments
sont conservés autant que possible, seuls les fragments excédentaires sont réduits ou
retirés lors d’une diminution. Aucune fusion globale des anciens pointages.

Le contrôle du plafond porte sur le total final de la journée : on peut déplacer des
heures d’une ligne à l’autre sans blocage lié à un dépassement intermédiaire. Toute
cellule invalide entraîne le refus de l’ensemble. Les cumuls consommés des études sont
recalculés dans la même transaction. Un conflit de version renvoie 409 et conserve le
brouillon affiché ; « Recharger la semaine » permet de récupérer l’état courant après
confirmation d’abandon. Les changements de semaine/sous-onglet et la navigation vers
une autre page demandent confirmation si des modifications restent à enregistrer.
Le navigateur est averti lors de la fermeture ou du rechargement de page.

Les pointages du samedi/dimanche restent conservés et corrigibles dans Mon activité ;
ils ne sont pas ajoutés aux cinq colonnes ni au total lundi–vendredi. Le contrôle
hebdomadaire existant reste calculé sur sept jours. Son état et son commentaire sont
consultables sur la grille personnelle, sans donner accès aux contrôles des collègues.
Une correction rend le contrôle précédent obsolète grâce à la même empreinte de
révision que celle utilisée par le pilote local.

## API et fichiers

- `GET /api/v1/time-week?week=YYYY-MM-DD` : lundi, saisies personnelles, plafond,
  révision et état du contrôle.
- `PUT /api/v1/time-week?week=YYYY-MM-DD` : révision attendue et cellules modifiées,
  avec contrôle de permission `time_entries.manage`, affectation et section.
- Les routes existantes `time-entries` et `time-summary` acceptent désormais
  `start_date` et `end_date` facultatifs pour la consultation mensuelle. Les anciens
  appels sans dates gardent leur comportement.
- Aucune nouvelle table, migration ou dépendance.

Frontend : `ProjectWorkspace.tsx`, composants `project/WeeklyGrid.tsx`,
`StudyPortfolio.tsx`, `ActivityHistory.tsx`, types et utilitaires `project/types.ts`.
Backend : `time_tracking/weekly.py`, `repository.py`, `router.py`, filtres temporels
`service.py` et empreinte partagée `planning/review.py`.
Tests : `project/ProjectWorkspace.test.tsx`, adaptation d’`Administration.test.tsx`,
`test_weekly_grid.py`, intégrations pointage/contrôle, `e2e/project-workspace.spec.ts`.

## Recette

1. Avec un RP ou un admin testant ce rôle et ses données de démonstration, ouvrir
   Mon pointage ; vérifier cinq jours, plafond et contrôle hebdomadaire.
2. Ajouter une étude et une activité. Saisir 4,6 h et 3 h le même jour : total 7,6 h.
   Déplacer les heures entre ces lignes et enregistrer ; contrôler les cumuls étude.
3. Dépasser le plafond, saisir trois décimales ou une date future : refus sans écriture
   partielle. Effacer une cellule puis enregistrer : retrait audité.
4. Ouvrir la même semaine dans deux fenêtres : après sauvegarde dans la première,
   la seconde doit recevoir un conflit sans écraser les données.
5. Après contrôle local, corriger une saisie : l’état doit devenir À recontrôler.
6. Rechercher/filtrer une étude, consulter sa fiche, puis utiliser Pointer cette étude.
7. Comparer le mois courant et Tout l’historique ; vérifier un pointage de week-end.
8. Vérifier les refus d’accès central/local à l’API personnelle et le périmètre du chef.

Vérifications locales : tests frontend et backend hors intégration, lint, formatage,
typage et build frontend. Les tests de santé/workflow documentaire sont exclus du
lancement backend local faute de libgobject pour WeasyPrint. La recette d’intégration
PostgreSQL et les E2E sont préparés mais non exécutés : le socket Docker est inaccessible
ici, y compris après tentative hors sandbox. Ne pas considérer cette recette comme validée.
