# Indicateurs du pilote central

Troisième onglet « Indicateur » du pilotage central, validé par l’utilisateur.
Aucun onglet équivalent ajouté aux profils externes ou locaux. Le serveur conserve
les permissions `steering.central` ; aucune nouvelle route ou migration.

## Périmètres

Le portefeuille utilise `/planning/central/overview?portfolio=true` avec les
filtres métier et de dates. Il comprend les études terminées. La projection
capacitaire utilise `/planning/central/load-plan` avec les mêmes filtres, sans
les paramètres de période du portefeuille. Elle exclut les études terminées.
Les mois affichés (18 maximum) s’appliquent aux échéances et aux cellules de capacité,
pas au dénominateur des statuts. Les projections continuent à suivre les règles
serveur : un filtre parc/nature/priorité réduit la charge, pas la capacité du site.

## Règles des dix indicateurs

| Indicateur | Calcul et limites |
|---|---|
| État du portefeuille | Effectif du statut / effectif du portefeuille filtré × 100 ; une décimale, effectif indiqué. Portefeuille vide : tiret, pas 0 % de réussite. Les arrondis peuvent donner 99,9 ou 100,1 % au total. |
| Études prioritaires | Études actives bloquées, en retard ou à replanifier ; priorité parc puis priorité étude puis référence. |
| Adéquation au besoin | Fin planifiée ≤ fin souhaitée parmi les études actives avec fin planifiée. Sans échéance affiché séparément ; écarts positifs en jours calendaires. |
| Échéances | Fin planifiée des études actives, par mois/statut/priorité parc et étude ; barres et valeurs ouvrent les études. |
| Charge/capacité | Courbes pour un site et une spécialité, valeurs tabulaires pour tous ; taux charge / capacité. Capacité nulle avec charge : « Sans capacité ». |
| Surcharges | max(charge − capacité, 0) calculé séparément par site/spécialité/mois ; classement par heures excédentaires et accès aux études contributrices. |
| Marges | max(capacité − charge, 0), dans chaque cellule ; incertitudes conservées. Une marge ne garantit pas la faisabilité d’un transfert. |
| Reste à charge | Somme des restes positifs connus des études actives, répartie séparément par parc, nature et priorité. Les trois répartitions ne doivent pas être additionnées. Les valeurs absentes sont comptées séparément. |
| Dépassement d’estimation | Consommé > estimation pour les études actives ayant une estimation ; détail des heures dépassées. Aucun avancement technique déduit. |
| Fiabilité | Comptages distincts : sans estimation, sans échéance, ventilation absente ou somme différente de 100 %. Une étude peut appartenir à plusieurs catégories. |

La synthèse « Capacité à répondre au besoin » juxtapose les études dont le plan
dépasse le besoin, les prévisions incomplètes et le nombre de cellules surchargées.
Elle ne prétend ni calculer une probabilité de réussite ni compenser un déficit
par une capacité d’un autre site ou d’une autre spécialité. Les alertes utilisent
les calculs et statuts transmis par le serveur, sans reconstruire le cycle métier.

## Interface et maintenance

`CentralIndicators.tsx` présente les indicateurs et réutilise `StudyList`,
`StudyOverview` et `DetailView` pour les consultations. `IndicatorTrajectory.tsx`
porte la sélection de la série et sa représentation SVG avec alternative tabulaire.
L’intégration est dans `ReportWorkspace.tsx`. Les styles de tableaux et barres
restent dans `design-system/dsfr.css`. Aucun téléchargement de ressources externes.

Les indicateurs historiques (flux de création/clôture, délai de validation,
replanifications, respect des délais à la clôture) restent hors de cette version.

## Recette

Lint, typage et compilation frontend réussis. La suite complète comporte 121 tests
réussis dans 35 fichiers. Après précision du dénominateur du respect des échéances,
les huit tests ciblés des indicateurs et du pilotage central ont été rejoués avec
succès. Le parcours Chromium dédié valide le troisième onglet, les pourcentages,
l’ouverture des études d’un statut et le retour au plan de charges. La recette
utilise une base éphémère distincte, supprimée à l’issue des vérifications.
Pour cette première version : aucun changement backend, schéma ou droit ; aucune mesure de performance en charge
ni déclaration de conformité d’accessibilité exhaustive dans cette intervention.


## Évolution : synthèse graphique et choix multiples

Les statuts et le respect des échéances utilisent des anneaux de répartition.
Les échéances mensuelles, les surcharges et les marges par site/spécialité,
ainsi que la répartition du reste à charge, utilisent des barres comparatives.
Les parts du portefeuille restent exprimées en pourcentage, avec les effectifs.
Les études se consultent au clic ; les tableaux détaillés sont repliés par défaut.
Les surcharges sont cumulées sur les mois affichés sans compensation par les
marges d’autres mois, sites ou spécialités. Les dates et incertitudes restent visibles.

Les filtres catégoriels du plan de charges et des indicateurs proposent des
cases à cocher : union des choix dans un filtre, intersection entre filtres.
Le portefeuille conserve ses filtres multiples dans les en-têtes de colonnes.
Les dates et bornes numériques restent des intervalles.

Le paramètre HTTP optionnel `selection` contient un objet JSON de listes de
valeurs ; les paramètres simples restent compatibles. Les filtres de site,
section et responsable sont contrôlés dans le périmètre de l’utilisateur.
Une sélection invalide renvoie 422, une sélection hors périmètre 403.
Pour plusieurs spécialités, seules leurs parts de charge et de capacité sont
additionnées ; une étude reste présente une seule fois dans le portefeuille.
Aucune modification de schéma ou de droits, aucune nouvelle dépendance.


### Vérifications de cette évolution

- Backend : Ruff, Mypy (167 fichiers), 69 tests unitaires réussis ; test
  d’intégration PostgreSQL de sélection multisite, absence de doublon,
  refus hors périmètre et erreur 422 réussi.
- Frontend : lint, TypeScript et build réussis ; 122 tests réussis (36 fichiers).
  Après sécurisation des champs textuels commençant par un crochet, lint/build
  et les six tests ciblés des filtres et du pilotage ont été rejoués avec succès.
- Chromium : parcours indicateurs (dont deux natures sélectionnées), filtres
  portefeuille/plan et DSFR réussis. Le premier essai DSFR échouait faute de
  données Client ; il passe après préparation des données de démonstration.
- Base de recette éphémère distincte des données de travail. La suite complète
  d’intégration backend n’a pas été rejouée : ses défauts antérieurs restent
  consignés dans `AUDIT_MAINTENABILITE.md`.
- Aucune mesure de performance comparative ; aucun gain chiffré annoncé.
