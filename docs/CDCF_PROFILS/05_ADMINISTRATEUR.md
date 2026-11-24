# CDCF — Administrateur

> Version de travail issue du POC — 11 septembre 2026. À instruire et valider en atelier métier.
> Ce document exprime des attendus fonctionnels ; il ne vaut pas engagement de réalisation ni recette de production.

## Finalité et périmètre

Administrer les accès, les référentiels et la traçabilité, et permettre une recette contrôlée des profils.

Administration transverse, distincte du pilotage central. Les droits de test du POC ne constituent pas une règle d’accès opérationnel universelle.

## Situations de travail à observer

Les ateliers doivent partir de cas réels anonymisés : traitement courant, urgence, absence d’un acteur, refus, correction et changement de périmètre. Pour chaque cas, relever les outils actuels, les ressaisies, la fréquence, le temps passé et les informations manquantes.

## Exigences fonctionnelles issues du POC

Toutes les lignes ci-dessous constituent une base issue du POC et des dernières décisions utilisateur, à confirmer. Les limites et questions finales ne sont pas des fonctionnalités acquises.

| ID | Fonction / besoin | Attendu du SI | Critère de recette métier |
|---|---|---|---|
| ADM-01 | **Gérer les accès** — Associer chaque utilisateur à des droits et un périmètre explicites. | Créer/activer/désactiver les profils applicatifs, rattacher site et section, attribuer le rôle ; utiliser le fournisseur d’identité pour l’authentification. | Un utilisateur désactivé ne peut plus effectuer d’actions ; un rôle local sans rattachement ne reçoit pas un accès global. |
| ADM-02 | **Gérer les référentiels** — Maintenir des valeurs cohérentes sans casser l’historique. | Gérer sites, sections, compétences, catégories d’activité, types documentaires et autres référentiels autorisés ; contrôler dépendances et désactivation. | Une valeur utilisée ne peut pas être supprimée en laissant des références orphelines ; l’historique reste lisible. |
| ADM-03 | **Consulter les traces autorisées** — Comprendre qui a changé une donnée structurante. | Consulter acteur, action, date, objet et avant/après selon les droits d’audit. | Une modification de droits ou de rattachement laisse une trace exploitable sans divulguer de secrets. |
| ADM-04 | **Tester les profils en environnement dédié** — Recetter chaque périmètre sans déformer le compte administrateur. | Basculer explicitement vers un profil de test ; utiliser ses restrictions et des données fictives. | Le mode effectif est visible ; un test local ne permet pas de consulter un autre site ; aucune identité par défaut n’est ajoutée en production. |
| ADM-05 | **Préparer et exporter les données de recette** — Disposer de cas représentatifs reproductibles. | Utiliser des jeux fictifs, cas de surcharge, validation, refus, transfert et données manquantes ; isoler les opérations destructrices. | Un jeu nominal sans surcharge et un jeu de cas limites sont identifiables ; la restauration est testable. |

## Données produites et responsabilité

- Rôles et rattachements applicatifs, activation des comptes.
- Référentiels administrables, données fictives et paramètres de recette autorisés.

Les données structurantes doivent être datées, attribuées à leur auteur et réutilisées sans ressaisie. La personne qui saisit une proposition n’est pas nécessairement celle qui la rend effective.

## Échanges avec les autres profils

- Responsables métier → demandes d’accès/référentiel → administrateur.
- Administrateur → recette avec les profils → validation par les représentants métier.
- Exploitation informatique → sauvegarde/restauration et identité ; responsabilités à contractualiser.

## Déroulé de recette à préparer

1. Préparer un compte administrateur, son périmètre, un cas nominal et un objet hors périmètre.
2. Exécuter les fonctions du tableau et noter, pour chaque ID, résultat attendu, résultat observé et preuve.
3. Introduire une valeur manquante, un refus ou une modification concurrente ; vérifier les explications et la conservation des données.
4. Vérifier les effets chez le profil destinataire et dans les restitutions communes.
5. Faire confirmer par le représentant métier les écarts bloquants et les améliorations souhaitées.

## Questions d’approfondissement

- **ADM-Q01** — Faut-il distinguer administrateur technique, administrateur fonctionnel et auditeur ?
- **ADM-Q02** — Quelles permissions exceptionnelles du POC doivent être retirées en production ?
- **ADM-Q03** — Qui approuve un changement de rôle, de site et de section ?
- **ADM-Q04** — Le multi-rôle ou le multi-site sont-ils nécessaires ? Quelle règle en cas de cumul ?
- **ADM-Q05** — Quelles durées de conservation des historiques et des données personnelles ?
- **ADM-Q06** — Qui assure sauvegarde, restauration, support, surveillance et reprise après incident ?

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

## Extension cible — organismes et comptes Client (batch 12)

Le [batch Client](../BATCH_12.md), non implémenté, prévoit l’administration des
organismes et appartenances, l’attribution du rôle CLIENT et la révocation des
accès. Le rattachement doit être contrôlé et historisé, sans déduction du champ
libre client des études. La recette doit couvrir deux membres du même organisme,
un organisme tiers et un membre désactivé. Les modalités d’habilitation et le
rattachement du portefeuille historique restent à préciser (CL-Q01/CL-Q05).
Le rôle ADMIN reste distinct du pilote central et ne reçoit pas implicitement
une responsabilité de publication métier. Voir le [CDCF Client](07_CLIENT_CIBLE.md).

## Mise en œuvre du batch 12 — décisions appliquées

Le [batch 12](../BATCH_12.md) implémente le dépôt sans site et le suivi organisme.
Le pilote central choisit le site ; le RP propose l’échéance, transmise au Client
après validation chef de section puis pilote local. Le formulaire inclut le parc.
ADMIN gère organismes, comptes et reprise explicite des études. Les commentaires
externes suivent le plan approuvé ; les commentaires internes restent confidentiels.
Voir [ADR 0008](../adr/0008-client-portal.md), qui précise les questions antérieures.
Les autres options d’atelier restent à arbitrer. Le Super Client est une proposition
du [batch 13](../BATCH_13.md), non une extension déjà active des droits Client.
