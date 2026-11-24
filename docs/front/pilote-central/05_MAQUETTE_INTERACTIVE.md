# 5. Scénarios de maquette interactive

**État : scénario à prototyper et à valider.** Le POC React est cliquable,
mais il n'a pas été conçu selon la chaîne documentaire proposée. Aucun fichier
de maquette autonome validé par les métiers n'est encore rattaché ici.

Une maquette utile doit simuler ces passages avec des données **fictives** ;
elle n'a pas besoin de reproduire le backend :

| Écran de départ | Geste | État attendu à montrer |
|---|---|---|
| Portefeuille | Choisir deux sites, le parc P0 et le statut Ouvert | Résultat filtré, critères actifs, compteur et tris conservés |
| Étude Ouvert | Ouvrir la fiche puis Valider l'étude | Choix du site et confirmation de la nature, statut À planifier après succès |
| Plan | Choisir une spécialité et un mois surchargé | Comparaison des sites, panneau avec histogramme et études classées |
| Détail de cellule | Cliquer sur un autre mois puis une étude | Mois et filtres conservés, fiche accessible, retour au détail |
| Indicateur | Cliquer sur une part « Bloquée » | Liste des études correspondantes ; retour au graphique |
| Simulation | Saisir un besoin P0 et deux spécialités | Sites comparés, déficit, heures déplacées, nouvelle fin et reliquat |
| Simulation recalculée | Modifier la charge après avoir simulé | Ancien résultat invalidé ; nouveau calcul explicite |

Le prototype doit aussi comprendre un portefeuille vide, une capacité nulle,
une étude sans estimation et une erreur de validation. Prévoir une lecture
mobile et clavier pour la carte et les panneaux. La confirmation d'une maquette
porte sur la compréhension et l'enchaînement des tâches ; les calculs métier
restent ceux des API et de leur recette.

**À consigner lors de l'atelier** : version ou lien de la maquette, date,
profils présents, tâches réalisées, décisions acceptées, incompréhensions,
corrections demandées et arbitrages restant ouverts. Tant que ces éléments
n'existent pas, la maquette garde le statut « à valider ».
