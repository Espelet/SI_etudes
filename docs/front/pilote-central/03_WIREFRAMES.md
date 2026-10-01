# 3. Wireframes de référence

**Statut : schémas textuels reconstruits à partir du POC, à discuter en atelier.**
Ils définissent la hiérarchie des informations et les interactions attendues,
sans imposer une largeur, une couleur ou une mise en page pixel par pixel.
Sur petit écran, les commandes précèdent les données ; les tableaux peuvent
défiler horizontalement et gardent un intitulé accessible.

## A. Pilotage — portefeuille (PC-F01, PC-F02)

```text
Navigation : Créer une étude | Pilotage | Simulation par site | Exports
Pilotage : [Portefeuilles d'études] [Plan de charges] [Indicateur]

PORTFEUILLES D'ÉTUDES
[Statuts cliquables : Ouvert | À planifier | En cours | À replanifier |
 Bloquée | Terminée]                 [Résultat filtré / total]

| Statut | Étude ↕ filtre | Parc ↕ filtre | Nature ↕ filtre |
| Priorité ↕ filtre | Échéance ↕ filtre | Charge ↕ filtre |
| Site ↕ filtre | Spécialités ↕ filtre |
[Critères actifs, chacun retirable]      [Réinitialiser]
[Pagination]

Clic sur étude → panneau fiche, retour à la même liste.
```

Le bouton de l'en-tête de colonne réunit **filtre et tris**. Les choix multiples
d'une colonne s'additionnent, les colonnes se croisent, les tris se cumulent.
Une échéance absente ou seulement souhaitée est nommée comme telle.

## B. Pilotage — plan de charges (PC-F02, PC-F03)

```text
PLAN DE CHARGES
[Mois affichés : début / fin, 18 maximum] [Ordre : spécialité puis site ↕]
[Études prises en compte : Site/BE, Parc (priorité), Nature, Priorité,
 Statut, Spécialité, Échéance, autres critères]
[Critères actifs]

| Spécialité | Site A | mois 1 ... mois n |
|             | Site B | taux + état       |
| autre       | Site A | ...               |
[Légende 0–100 %, >100 %, sans capacité, incertitude]

Clic sur cellule → panneau Site / Spécialité / Mois
  [Histogramme mensuel ; clic sur une barre = nouveau mois]
  [Études concernées, priorités puis fiche au clic]
  [Valeurs exactes par mois : charge, capacité, écart]
```

Le premier axe de comparaison est la **spécialité**, puis le site. La fenêtre
mensuelle change l'affichage sans changer les études prises en compte. Le
graphique et son tableau donnent la même information ; un taux supérieur à
100 % est lisible même si la teinte atteint son maximum.

## C. Pilotage — indicateur (PC-F04)

```text
INDICATEUR
[Filtres d'études partagés] [Mois affichés pour les projections]

[État du portefeuille : anneau en % et statuts ouvrant les études]
[Engagements : conforme / retard / sans date]
[Échéances à venir : barres mensuelles ouvrant les études]
[Charge-capacité : trajectoire site + spécialité]
[Surcharges / marges : barres comparatives site × spécialité]
[Reste à charge : répartitions séparées parc / nature / priorité]
[Qualité des prévisions et estimations dépassées]

[Détails chiffrés et tableaux dans des volets secondaires]
```

Les graphiques aident à choisir **où regarder** ; ils ne masquent ni le nombre
d'études derrière un pourcentage ni les données nécessaires pour vérifier une
décision. Une marge d'un site ne compense pas visuellement la surcharge d'un
autre. Les études terminées entrent dans les parts du portefeuille, pas dans
la projection capacitaire future.

## D. Simulation par site (PC-F05, PC-F06)

```text
SIMULATION D'ACCUEIL
[Besoin : parc, priorités, nature, heures, début, fin souhaitée]
[Répartition : spécialité A % + spécialité B % = 100 %]
[Simuler]

Résultats : [Sites comparables, tension, déficit, incertitudes]
[Choisir 2 ou 3 sites]
[Comparaison par site] [Trajectoires mensuelles]
  [Même horizon, même échelle, spécialité commune]
  [Clic sur un mois → besoin simulé, déplacements, fins modifiées,
   études concurrentes et valeurs détaillées]
```

L'entrée de simulation garde le besoin visible avant les résultats. Les heures
déplacées et celles sans créneau sont explicites. Modifier la saisie exige une
nouvelle simulation pour afficher des résultats à jour.

## E. Fiche étude depuis le portefeuille (PC-F01, PC-F07)

```text
Panneau latéral : référence · intitulé · statut / priorité / nature
[Calendrier : souhaitée / planifiée / communiquée selon droit]
[Charge : estimée / consommée / reste, spécialités]
[Site, section, responsable] [Besoin et interlocuteurs]
[Indice et historique des replanifications ; commentaires associés]
[Validation centrale si Ouvert]
...
[Changer de site en bas de fiche, avec conséquence et confirmation]
```

La fiche conserve son contexte d'ouverture. Les actions accessibles varient
selon le droit ; les commentaires internes ne sont pas projetés sur les vues
Client. Pour l'étude sans site, l'affectation est affichée comme à déterminer.
