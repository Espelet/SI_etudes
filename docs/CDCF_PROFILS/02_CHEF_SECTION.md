# CDCF — Chef de section

> Version de travail issue du POC — 11 septembre 2026. À instruire et valider en atelier métier.
> Ce document exprime des attendus fonctionnels ; il ne vaut pas engagement de réalisation ni recette de production.

## Finalité et périmètre

Piloter la production de sa section, vérifier les propositions et exercer aussi les activités de RP sur ses propres études.

Toutes les études de sa section et ses activités personnelles de RP. Aucun accès à l’onglet Équipe et capacités ; aucun droit transverse aux autres sections.

## Situations de travail à observer

Les ateliers doivent partir de cas réels anonymisés : traitement courant, urgence, absence d’un acteur, refus, correction et changement de périmètre. Pour chaque cas, relever les outils actuels, les ressaisies, la fréquence, le temps passé et les informations manquantes.

## Exigences fonctionnelles issues du POC

Toutes les lignes ci-dessous constituent une base issue du POC et des dernières décisions utilisateur, à confirmer. Les limites et questions finales ne sont pas des fonctionnalités acquises.

| ID | Fonction / besoin | Attendu du SI | Critère de recette métier |
|---|---|---|---|
| CS-01 | **Piloter la section** — Identifier les priorités, les retards et les demandes en attente. | Présenter le portefeuille et les charges de la section, filtrables par RP, parc, spécialité, nature, priorité et statut. | Aucun filtre ni accès direct ne révèle une autre section ; la fonction RP reste limitée à ses études affectées. |
| CS-02 | **Examiner une planification** — Vérifier la cohérence technique avant engagement local. | Afficher proposition, plan actuel, différence de charge/dates, commentaire, indice cible et contexte capacitaire ; valider ou refuser avec motif. | La validation de section seule ne met pas le plan en vigueur ; elle ouvre la décision locale. |
| CS-03 | **Valider un blocage** — Qualifier l’empêchement signalé par le RP. | Examiner le commentaire et le contexte ; approuver ou refuser. Définir en atelier le responsable et les preuves de levée. | L’approbation de section rend le blocage effectif ; le refus est expliqué et historisé. |
| CS-04 | **Examiner la clôture** — Vérifier la complétude technique des travaux. | Consulter les livrables et le bilan avant validation de premier niveau. | Après accord de section, le pilote local doit encore décider ; aucun passage prématuré à terminé. |
| CS-05 | **Définir la ventilation des études** — Rendre les charges exploitables par spécialité. | Attribuer les spécialités et les parts totalisant 100 %, dans la limite de deux du POC. | Une somme différente de 100 % est refusée ; le recalcul de charge utilise les parts validées. |
| CS-06 | **Valider les documents** — Assurer le premier contrôle documentaire. | Consulter la version soumise et ses représentations ; valider ou refuser avec commentaire avant validation locale. | Une décision vise une version précise ; une version modifiée exige un nouveau circuit. |
| CS-07 | **Exercer la double casquette RP** — Travailler sur ses études sans perdre le pilotage de section. | Donner accès aux fonctions RP dans un espace personnel distinct des décisions de section. | Un pointage saisi concerne son identité ; le rôle chef de section n’autorise pas à pointer au nom d’un collègue. |

## Données produites et responsabilité

- Décisions de section et motifs de refus.
- Ventilation par spécialité des études de la section.
- Données RP sur ses propres études et documents.

Les données structurantes doivent être datées, attribuées à leur auteur et réutilisées sans ressaisie. La personne qui saisit une proposition n’est pas nécessairement celle qui la rend effective.

## Échanges avec les autres profils

- RP → contrôle technique chef de section → pilote local.
- Pilote local → arbitrage des affectations et maquette ; chef de section → remontée des besoins de sa section.

## Déroulé de recette à préparer

1. Préparer un compte chef de section, son périmètre, un cas nominal et un objet hors périmètre.
2. Exécuter les fonctions du tableau et noter, pour chaque ID, résultat attendu, résultat observé et preuve.
3. Introduire une valeur manquante, un refus ou une modification concurrente ; vérifier les explications et la conservation des données.
4. Vérifier les effets chez le profil destinataire et dans les restitutions communes.
5. Faire confirmer par le représentant métier les écarts bloquants et les améliorations souhaitées.

## Questions d’approfondissement

- **CS-Q01** — Le chef de section peut-il valider sa propre proposition RP ? Le POC le permet ; faut-il un autre valideur ou une délégation ?
- **CS-Q02** — L’affectation au RP doit-elle rester possible au chef de section, comme dans le POC, ou exclusivement au pilote local ?
- **CS-Q03** — Le chef de section doit-il pouvoir créer une étude, ou seulement contribuer à sa qualification ?
- **CS-Q04** — Le contrôle hebdomadaire de pointage est-il réalisé par le chef de section, le pilote local, ou deux étapes distinctes ?
- **CS-Q05** — Qui remplace un chef de section absent et pendant quelle période ?
- **CS-Q06** — Quelle procédure de levée d’un blocage retenir parmi les chemins du POC ?

## Décisions d’atelier

| Question / exigence | Réponse / décision | Priorité | Responsable de décision | Date | Critère validé |
|---|---|---|---|---|---|
| À compléter | | Indispensable / souhaitable / ultérieur | | | |

## Références

- [Socle commun et règles transverses](00_SOCLE_COMMUN.md)
- [CDCF historique](../CDCF.md)
- [Permissions et évolutions](../PERMISSIONS.md)
- [Cycle des propositions et validations](../adr/0007-study-review-workflow.md)
- [Retour au dossier d’ateliers](README.md)
