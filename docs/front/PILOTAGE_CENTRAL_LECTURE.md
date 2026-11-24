# Lecture du pilotage central

> Ce document distingue les choix livrés et les propositions à arbitrer.
> La synthèse du parcours actuel figure dans le
> [dossier pilote central](pilote-central/README.md).

Organisation actuelle : Pilotage regroupe Portefeuilles d’études et Plan de charges.
La synthèse distincte est retirée. Le plan n’affiche plus les raccourcis de statut
en doublon des filtres, la période, le consommé total ni la matrice de dépassements
par site. Les API et calculs correspondants sont conservés. Les filtres restent
partagés entre les deux pages. Dans le détail de la carte, tri par parc puis priorité
d’étude P0, P1, P2 (P0 en premier, indépendamment du rang numérique du référentiel).

Les filtres principaux sont Site/BE, parc avec sa priorité, nature et priorité
d’étude. Les autres paramètres restent dans les filtres avancés. La recherche
générale est retirée de cet espace. Les compteurs terminées/en cours/en retard/
à replanifier/bloquées appliquent un filtre et ouvrent le portefeuille.

Le portefeuille central n’impose plus de période de consultation : `portfolio=true`
retire le critère de recouvrement temporel, en conservant les droits et les autres
filtres. Le booléen `finished` utilise le statut métier terminé côté backend.
Les périodes de la synthèse sont conservées. Les exports disposent de leur propre
onglet et de critères indépendants ; les périmètres et exclusions documentaires
restent inchangés.

La carte classe les lignes par spécialité puis site, pour comparer les sites
dans un même métier. Dans le détail d’une cellule, un sélecteur de mois et la liste
des études expliquent les charges. La liste utilise les références issues du
calcul mensuel et les fiches déjà autorisées du rapport. Elle indique parc/priorité,
priorité/statut de l’étude, RP, dates et reste à charge global (pas une contribution
mensuelle). Aucune décision ni transfert automatique n’est ajouté.

La liste d’une cellule est triée par priorité de parc croissante, puis rang de
priorité d’étude croissant, puis référence pour départager les égalités. Le rang
est fourni par le backend ; une priorité non renseignée est classée après les
rangs connus. Cliquer sur référence/intitulé ouvre la fiche complète en lecture,
avec retour à la même cellule sans perdre le mois sélectionné.

## Propositions à arbitrer

1. **Tenue des engagements** : comparer, pour chaque site/spécialité et chaque
   échéance mensuelle, la charge cumulée à livrer et la capacité cumulée mobilisable.
   Afficher le déficit en heures, le premier mois en tension et les études exposées.
   Respecter les dates de début pour ne pas attribuer une capacité antérieure au besoin.
   Un solde positif ne garantit pas à lui seul la faisabilité : disponibilités des RP,
   compétences conjointes, priorités et données incomplètes doivent être prises en compte.
2. **Comparaison de sites** : épingler deux ou trois sites sur une spécialité et un
   horizon commun, avec marge mensuelle, déficit et qualité des estimations, pour
   préparer une discussion de transfert sans outil de transfert.
3. **Facteurs de surcharge** : contribution exacte en heures de chaque étude au mois
   et à la spécialité, tri par contribution et part cumulée. Ne pas assimiler le
   reste à charge global à cette contribution.
4. **Fiabilité** : montrer séparément les études non estimées, non planifiées ou
   mal ventilées, avec la date de dernière actualisation, avant tout verdict sur
   la capacité à tenir les engagements.

Validation : 51 tests frontend et 12 tests backend ciblés (dont PostgreSQL), build,
lint et typage. Les E2E navigateur n’ont pas été exécutés. Aucune migration requise.
