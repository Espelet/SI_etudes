# CDCF — Responsable de projet

> Version de travail issue du POC — 11 septembre 2026. À instruire et valider en atelier métier.
> Ce document exprime des attendus fonctionnels ; il ne vaut pas engagement de réalisation ni recette de production.

## Finalité et périmètre

Conduire les études affectées, produire une estimation fiable, déclarer le travail réalisé et préparer les livrables.

Ses études affectées et ses propres pointages. Les référentiels utiles sont consultables ; la gestion des personnes et les arbitrages multisites restent hors périmètre.

## Situations de travail à observer

Les ateliers doivent partir de cas réels anonymisés : traitement courant, urgence, absence d’un acteur, refus, correction et changement de périmètre. Pour chaque cas, relever les outils actuels, les ressaisies, la fréquence, le temps passé et les informations manquantes.

## Exigences fonctionnelles issues du POC

Toutes les lignes ci-dessous constituent une base issue du POC et des dernières décisions utilisateur, à confirmer. Les limites et questions finales ne sont pas des fonctionnalités acquises.

| ID | Fonction / besoin | Attendu du SI | Critère de recette métier |
|---|---|---|---|
| RP-01 | **Consulter son portefeuille** — Identifier les travaux à traiter, leurs priorités et les validations attendues. | Afficher référence, titre, parc et priorité, nature, statut, échéances, charge, consommé, reste et spécialités. Combiner filtres et tris sans perdre le contexte de la fiche. | Une étude affectée apparaît ; une étude étrangère est refusée même par accès direct. |
| RP-02 | **Proposer la planification** — S’engager sur une estimation et une échéance réalistes après affectation. | Saisir les heures estimées et la fin planifiée ; soumettre au chef de section puis au pilote local. Distinguer proposition et plan validé. | Avant validation locale, le plan proposé ne remplace pas le plan de référence ; les étapes et motifs de refus sont visibles. |
| RP-03 | **Replanifier** — Expliquer et faire approuver un nouvel engagement. | Ouvrir le formulaire par action dédiée ; le présenter en premier si l’étude est à replanifier. Exiger un commentaire et reprendre les deux validations. | Après validation, l’indice passe de A à B ; un refus ne consomme pas d’indice et son motif reste consultable. |
| RP-04 | **Pointer l’activité** — Enregistrer les heures réellement réalisées sans double saisie. | Présenter une grille hebdomadaire lundi–vendredi, jours en colonnes, études/activités en lignes, totaux journaliers. Gérer les activités hors étude, virgules décimales et retours d’erreur. | Le total d’une journée respecte le plafond configuré, toutes activités confondues ; une correction actualise le consommé et le contrôle hebdomadaire. |
| RP-05 | **Signaler un blocage** — Faire connaître un empêchement et sa cause. | Ouvrir une justification contextuelle puis confirmer la demande ; le chef de section valide son effet sur le statut. | Sans justification, la soumission est refusée ; la simple demande ne rend pas encore l’étude bloquée. |
| RP-06 | **Proposer la clôture** — Déclarer la fin des travaux pour décision hiérarchique. | Soumettre la clôture depuis la fiche, puis consulter les avis du chef de section et du pilote local. | L’étude reste active avant les deux accords ; après clôture, elle sort du plan futur mais reste dans les historiques. |
| RP-07 | **Réserver et rédiger les documents** — Produire des livrables identifiés et traçables. | Réserver un numéro, libérer un numéro inutilisé, enregistrer un brouillon sans réindicer, créer explicitement une nouvelle version et soumettre à validation. Générer les représentations DOCX/PDF. | Une sauvegarde de brouillon conserve l’indice ; une version soumise n’est plus modifiable librement ; un numéro libéré reste historisé. |
| RP-08 | **Comprendre l’historique** — Retrouver les engagements et les raisons de leurs évolutions. | Associer indices, anciennes/nouvelles échéances, estimations, commentaires, validations et changements de site. | L’indice courant renvoie à une replanification approuvée et à son commentaire, distincts des versions documentaires. |

## Données produites et responsabilité

- Charge estimée, fin planifiée proposée et commentaire de replanification.
- Pointages par date, étude ou activité hors étude ; demandes de blocage et de clôture.
- Contenu documentaire, brouillons, réservations et soumissions.

Les données structurantes doivent être datées, attribuées à leur auteur et réutilisées sans ressaisie. La personne qui saisit une proposition n’est pas nécessairement celle qui la rend effective.

## Échanges avec les autres profils

- Création/validation centrale et affectation locale → prise en charge RP.
- Proposition RP → décision chef de section → décision pilote local.
- Pointages RP → contrôle hebdomadaire local → correction personnelle si nécessaire.

## Déroulé de recette à préparer

1. Préparer un compte responsable de projet, son périmètre, un cas nominal et un objet hors périmètre.
2. Exécuter les fonctions du tableau et noter, pour chaque ID, résultat attendu, résultat observé et preuve.
3. Introduire une valeur manquante, un refus ou une modification concurrente ; vérifier les explications et la conservation des données.
4. Vérifier les effets chez le profil destinataire et dans les restitutions communes.
5. Faire confirmer par le représentant métier les écarts bloquants et les améliorations souhaitées.

## Questions d’approfondissement

- **RP-Q01** — La charge saisie est-elle toujours une estimation totale, consommé inclus, ou faut-il saisir directement un reste à faire ?
- **RP-Q02** — Faut-il séparer avancement technique, heures consommées et reste estimé ? Qui met à jour chacun ?
- **RP-Q03** — Quels pas de saisie, délais de correction et règles pour le travail le week-end ?
- **RP-Q04** — Une demande de blocage doit-elle rester possible pendant une validation de planification en attente ?
- **RP-Q05** — Quels éléments et livrables sont obligatoires avant une proposition de clôture ?
- **RP-Q06** — Après transfert, quelles consultations historiques conserver à l’ancien RP ?
- **RP-Q07** — Faut-il un brouillon de planification et des notifications de décision ?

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
