# 1. Besoins et périmètre

## Décisions que le pilote central doit pouvoir prendre

Le pilote central qualifie les demandes, choisit le site qui les réalisera,
surveille les charges par site et spécialité, puis prépare les discussions
d'arbitrage. Une simulation éclaire ces discussions ; elle ne transfère pas
automatiquement la charge. La saisie de la planification et la validation du
plan suivent le circuit RP → chef de section → pilote local, défini dans
[l'ADR 0007](../../adr/0007-study-review-workflow.md).

| ID | Besoin et information décisive | Écran du POC | Source |
|---|---|---|---|
| PC-F01 | Repérer immédiatement les études à valider et comprendre statut, parc/priorité, nature, échéance, site et spécialités | Portefeuille et fiche | [CDCF PC-01/02](../../CDCF_PROFILS/04_PILOTE_CENTRAL.md), [cycle](../../adr/0006-study-lifecycle.md) |
| PC-F02 | Combiner plusieurs valeurs d'un critère, croiser les critères et ordonner les résultats sans perdre le contexte | Menus d'en-tête, filtres du plan | [Filtres](../FRONT_FILTRES.md) |
| PC-F03 | Voir, mois par mois, la charge et la MACAP de chaque spécialité sur chaque site ; identifier surcharge, incertitude et études contributrices | Carte de chaleur et détail mensuel | [Lecture du plan](../PILOTAGE_CENTRAL_LECTURE.md), [CDCF PC-03](../../CDCF_PROFILS/04_PILOTE_CENTRAL.md) |
| PC-F04 | Disposer d'indicateurs qui aident à choisir une action : part des statuts, échéances, engagements, surcharges, marges et qualité des prévisions | Indicateur | [Calculs](../INDICATEURS_CENTRAUX.md) |
| PC-F05 | Tester l'accueil d'un besoin par site avec parc, priorités, nature, spécialités ventilées, heures, début et échéance souhaitée | Simulation par site | [CDCF PC-04/05](../../CDCF_PROFILS/04_PILOTE_CENTRAL.md) |
| PC-F06 | Comparer deux ou trois sites sur un même horizon, lire les études concurrentes, les heures déplacées et les fins estimées | Comparaison et trajectoires de simulation | [Historique de simulation](../FRONT_PILOTE_CENTRAL.md) |
| PC-F07 | Valider une étude avec site et nature, ou la changer de site en gardant l'origine et en relançant le circuit de planification | Fiche étude | [CDCF PC-01/06/07](../../CDCF_PROFILS/04_PILOTE_CENTRAL.md) |
| PC-F08 | Exporter les données autorisées de son périmètre, hors détail documentaire, depuis un espace distinct | Exports | [Permissions](../../PERMISSIONS.md) |

## Contraintes de lecture communes

- La classification « nature » est unique ; la priorité du parc précède celle
  de l'étude dans les comparaisons. Le cycle de statuts affiché est Ouvert,
  À planifier, En cours, À replanifier, Bloquée et Terminée.
- Le portefeuille peut comprendre les études terminées. Le plan projeté part
  d'aujourd'hui et exclut les études terminées ; les mois visibles sont limités
  à 18 sans changer les calculs. Le graphique est mensuel.
- La capacité provient des spécialités et disponibilités des personnes ; une
  sélection de plusieurs spécialités cumule leurs parts sans compter plusieurs
  fois une étude. Les filtres ne doivent jamais élargir le périmètre permis.
- Un taux supérieur à 100 % reste lisible numériquement même si la palette de
  chaleur atteint sa couleur maximale à 100 %. Une capacité nulle et les
  données incomplètes sont signalées autrement que par la couleur seule.
- La simulation peut déplacer des heures moins prioritaires uniquement dans
  sa projection. Son plafond par mois et spécialité est le maximum de la MACAP
  et de la charge déjà planifiée ; les heures sans place restent explicites.

## Frontières et questions pour l'atelier

Le POC présente des aides à la décision ; il ne démontre pas à lui seul qu'un
site pourra tenir tous les engagements. Il manque notamment une règle métier
validée pour interpréter la capacité cumulée avant chaque fin planifiée et pour
attribuer précisément les causes d'un dépassement à chaque étude. Les
[propositions historiques](../PILOTAGE_CENTRAL_LECTURE.md#propositions-à-arbitrer)
restent des pistes, pas des fonctions livrées. L'atelier devra confirmer quelles
décisions le pilote prend chaque jour et quelles informations manquent pour les
prendre sans ouvrir plusieurs vues.
