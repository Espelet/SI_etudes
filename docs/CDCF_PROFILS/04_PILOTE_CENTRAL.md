# CDCF — Pilote central

> Version de travail issue du POC — 11 septembre 2026. À instruire et valider en atelier métier.
> Ce document exprime des attendus fonctionnels ; il ne vaut pas engagement de réalisation ni recette de production.

## Finalité et périmètre

Qualifier et prioriser la demande, répartir les études entre sites et apprécier la capacité du SI Études à répondre aux besoins.

Portefeuille et consolidations de tous les sites. Pas d’administration des comptes, de contrôle hebdomadaire, d’onglet Équipe et capacités ni d’accès documentaire détaillé.

## Situations de travail à observer

Les ateliers doivent partir de cas réels anonymisés : traitement courant, urgence, absence d’un acteur, refus, correction et changement de périmètre. Pour chaque cas, relever les outils actuels, les ressaisies, la fréquence, le temps passé et les informations manquantes.

## Exigences fonctionnelles issues du POC

Toutes les lignes ci-dessous constituent une base issue du POC et des dernières décisions utilisateur, à confirmer. Les limites et questions finales ne sont pas des fonctionnalités acquises.

| ID | Fonction / besoin | Attendu du SI | Critère de recette métier |
|---|---|---|---|
| PC-01 | **Créer et valider une étude** — Décider si le besoin entre dans le processus études. | Créer une étude ouverte ou examiner celle créée localement ; valider pour passage à À planifier. Le site peut être choisi sans section ni RP. | La validation est tracée ; elle n’équivaut pas à une validation de l’estimation future du RP. |
| PC-02 | **Piloter le portefeuille multisite** — Repérer les besoins à arbitrer. | Séparer portefeuille et plan de charges ; combiner filtres multivalués et tris successifs par site, parc/priorité, nature, priorité étude, statut et spécialité. | Plusieurs sites se combinent en OU, plusieurs colonnes en ET ; le tri suit un ordre de priorité visible avant pagination. |
| PC-03 | **Comparer les plans de charges** — Localiser la tension par site et spécialité dans le temps. | Afficher une carte mensuelle, spécialité comme premier axe de comparaison, puis histogramme au clic et études contributrices. Le POC affiche 18 mois et un gradient 0–100 %. | Une cellule expose charge, capacité et taux cohérents ; une surcharge > 100 % garde son taux réel ; aucune division par zéro. |
| PC-04 | **Simuler l’accueil d’un besoin** — Comparer les conséquences d’une étude nouvelle selon le site. | Saisir parc, priorité, nature, charge, spécialités/parts, début et échéance souhaitée. Comparer deux ou trois sites puis leurs trajectoires et études concurrentes. | Aucune étude ni affectation réelle n’est créée ou modifiée par la simulation ; les mêmes échelles permettent la comparaison. |
| PC-05 | **Expliquer les arbitrages simulés** — Comprendre les bénéfices et conséquences des priorités. | Montrer capacité libre, déficit, études moins prioritaires déplacées, heures, nouvelles fins estimées et reliquats sans créneau. Priorité parc puis étude selon le POC. | La charge est conservée ; le plafond mensuel simulé vaut max(MACAP, charge initiale). Un déplacement ne fait pas disparaître des heures. |
| PC-06 | **Changer le site d’une étude** — Réorienter explicitement la responsabilité de production. | Depuis le bas de fiche, choisir un autre site et confirmer ; retirer l’affectation et le plan courant, passer directement à À planifier. | L’historique indique Changement de site : départ ==> arrivée ; l’ancien RP perd ses droits courants ; le site d’accueil reprend le circuit. |
| PC-07 | **Lire les engagements et leur histoire** — Comprendre la stabilité des prévisions. | Afficher indice de planification, replanifications validées et commentaires, en distinguant demandes pendantes et décisions effectives. | Une hausse d’indice est liée à un plan approuvé ; un ancien commentaire n’est pas écrasé. |
| PC-08 | **Exporter les données centrales** — Permettre l’exploitation et la réversibilité. | Exporter tous les sites ou un périmètre filtré, y compris historiques autorisés, depuis un onglet distinct. | Les données documentaires restent exclues ; l’export global ne se limite pas aux 18 mois affichés. |

## Données produites et responsabilité

- Besoin créé/validé, priorité et qualification métier dans les droits autorisés.
- Site destinataire et décision de changement de site.
- Paramètres temporaires de simulation ; filtres de consultation et d’export.

Les données structurantes doivent être datées, attribuées à leur auteur et réutilisées sans ressaisie. La personne qui saisit une proposition n’est pas nécessairement celle qui la rend effective.

## Échanges avec les autres profils

- Demandeur/prescripteur → central → validation et choix du site → pilote local.
- Sites → plans et capacités → central → arbitrages et discussions de transfert.
- Central → exports et indicateurs → dialogue avec les instances métier, modalités à définir.

## Déroulé de recette à préparer

1. Préparer un compte pilote central, son périmètre, un cas nominal et un objet hors périmètre.
2. Exécuter les fonctions du tableau et noter, pour chaque ID, résultat attendu, résultat observé et preuve.
3. Introduire une valeur manquante, un refus ou une modification concurrente ; vérifier les explications et la conservation des données.
4. Vérifier les effets chez le profil destinataire et dans les restitutions communes.
5. Faire confirmer par le représentant métier les écarts bloquants et les améliorations souhaitées.

## Questions d’approfondissement

- **PC-Q01** — Quelles décisions doivent être prises chaque jour, semaine, mois et en revue de portefeuille ?
- **PC-Q02** — Quels engagements client faut-il comparer : date souhaitée, date acceptée, dernière date planifiée, jalons ?
- **PC-Q03** — La règle priorité du parc puis priorité étude est-elle absolue ? Quelles dérogations et validations ?
- **PC-Q04** — Quels indicateurs répondent à « pouvons-nous tenir le besoin ? » : heures en déficit, études menacées, dates estimées, taux de service ?
- **PC-Q05** — Un changement de site nécessite-t-il un accord des deux sites, une justification obligatoire ou une date d’effet ?
- **PC-Q06** — Quels scénarios faut-il comparer sans réintroduire une application automatique des simulations ?
- **PC-Q07** — Quels échanges avec la SIMMT : données, destinataires, fréquence et format ?
- **PC-Q08** — Les seuils de couleur, l’horizon de 18 mois et le plafond de simulation du POC doivent-ils être conservés ?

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

## Extension cible — articulation avec le Client (batch 12)

Le [batch Client](../BATCH_12.md), non implémenté, ajoute les études déposées par
un Client à l’instruction centrale, sans ressaisie ni validation automatique.
La validation d’entrée reste centrale ; le routage vers un site est à préciser
avec CL-Q03. Un transfert de site conserve l’organisme de l’étude. La publication
des commentaires et échéances externes doit être attribuée explicitement à un
acteur : elle ne devient pas automatiquement un droit du pilote central.
Voir le [CDCF Client](07_CLIENT_CIBLE.md).

## Mise en œuvre du batch 12 — décisions appliquées

Le [batch 12](../BATCH_12.md) implémente le dépôt sans site et le suivi organisme.
Le pilote central choisit le site ; le RP propose l’échéance, transmise au Client
après validation chef de section puis pilote local. Le formulaire inclut le parc.
ADMIN gère organismes, comptes et reprise explicite des études. Les commentaires
externes suivent le plan approuvé ; les commentaires internes restent confidentiels.
Voir [ADR 0008](../adr/0008-client-portal.md), qui précise les questions antérieures.
Les autres options d’atelier restent à arbitrer. Le Super Client est une proposition
du [batch 13](../BATCH_13.md), non une extension déjà active des droits Client.
