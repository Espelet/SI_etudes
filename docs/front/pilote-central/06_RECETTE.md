# 6. Critères de recette du parcours central

Cette grille relie les [besoins](01_BESOIN.md), les
[parcours](02_PARCOURS.md) et les [wireframes](03_WIREFRAMES.md). Elle sert
à la future validation métier. Les vérifications techniques historiques
figurent dans les documents de livraison ; elles ne valent pas validation de
la maquette par un pilote central.

| ID | Manipulation et résultat à observer |
|---|---|
| PC-F01 | Filtrer Ouvert, ouvrir la fiche, voir les informations décisives et revenir aux mêmes critères ; aucun statut ou échéance n'est inventé si la donnée manque. |
| PC-F02 | Sélectionner deux valeurs d'un filtre et un autre critère, appliquer deux tris ; vérifier l'ordre et les résultats après pagination et retour de fiche. |
| PC-F03 | Choisir un mois tendu, comparer sites d'une spécialité, lire taux réel, heures et incertitude ; changer le mois par l'histogramme et ouvrir une étude contributrice. |
| PC-F04 | Comparer parts du portefeuille et effectifs, échéances et surcharges ; vérifier le dénominateur, le mois et la liste d'études derrière chaque visuel. |
| PC-F05 | Simuler le même besoin sur plusieurs sites ; changer un paramètre puis vérifier qu'aucun ancien résultat ne paraît actuel. |
| PC-F06 | Examiner une étude déplacée : heures par spécialité, ancienne/nouvelle fin estimée et reliquat ; vérifier que le plan réel n'a pas changé. |
| PC-F07 | Valider une étude avec site et nature ; changer ensuite le site depuis la fiche ; vérifier À planifier, reprise du circuit et historique départ → arrivée. |
| PC-F08 | Exporter le périmètre autorisé ; vérifier que l'export n'inclut aucun détail documentaire ni données hors droit. |

Pour chaque ligne, couvrir au moins un cas nominal et un cas incomplet ou
refusé. Vérifier sur grand écran et mobile, au clavier et sans interpréter la
couleur seule. Une réponse serveur d'erreur doit être lisible et l'action ne
doit pas laisser croire qu'elle a réussi.

## Preuves déjà disponibles et limites

- Les documents [pilotage](../FRONT_PILOTE_CENTRAL.md),
  [filtres](../FRONT_FILTRES.md),
  [indicateurs](../INDICATEURS_CENTRAUX.md) et
  [DSFR](../AUDIT_DSFR.md) consignent des recettes techniques à des dates
  différentes. Elles ne prouvent pas que tous les scénarios ci-dessus ont été
  rejoués ensemble sur la version actuelle.
- Ce dossier a été rédigé par analyse documentaire et lecture du code ;
  **aucun atelier utilisateur ni essai de maquette n'a été conduit dans cette
  réorganisation documentaire**.
- Avant de déclarer ce dossier validé, lister les écarts observés, les faire
  arbitrer et renseigner une preuve et une date par scénario.
