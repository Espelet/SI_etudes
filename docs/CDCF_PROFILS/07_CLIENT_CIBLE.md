# CDCF — Client

> **Profil Client : socle implémenté au batch 12 ; options restant à arbitrer.**
> Version de travail 0.2 — 25 septembre 2026, à valider avec les représentants clients
> et le pilote central. Le périmètre réalisé est précisé en fin de document et dans BATCH_12.md.

Inscrit au [batch 12 — Profil Client](../BATCH_12.md) de la
[roadmap](../ROADMAP.md). Le socle est implémenté ; les options et questions non tranchées ci-dessous
restent des sujets d’atelier. Les décisions appliquées figurent en fin de document.

## 1. Finalité

Permettre au Client de créer une étude en exprimant son besoin, puis de suivre son
portefeuille sans ressaisie par les pilotes. Le Client doit pouvoir répondre à :
« Ma demande a-t-elle été reçue ? Est-elle acceptée ? Où en est-elle ? Quelle
échéance m’est communiquée ? Une action est-elle attendue de moi ? »

La création d’une étude ne vaut ni acceptation du besoin, ni engagement de délai,
ni réservation de capacité. Le pilote central conserve la validation d’entrée ;
la chaîne RP → chef de section → pilote local conserve la validation du plan.

## 2. Périmètre acquis et décisions en attente

**Demandé explicitement :** création d’études et consultation de son portefeuille.

Les arbitrages de routage et de publication sont désormais appliqués : central
pour le choix du site ; échéance RP transmise après validation finale locale.
Les formulations historiques « à décider » sur ces sujets sont précisées par
l’[ADR 0008](../adr/0008-client-portal.md).

**Décisions utilisateur confirmées :**

- **CL-D01 — Portefeuille de l’organisme :** chaque Client habilité consulte toutes
  les demandes de son organisme, quel que soit leur auteur. L’appartenance est
  administrée ; une saisie libre ne peut pas ouvrir un accès à un organisme.
- **CL-D02 — Suivi externe :** statut, échéance communiquée et commentaires destinés
  au Client. Les pointages, charges, affectations détaillées et historiques internes
  ne sont pas exposés. L’affichage du besoin initial permet de reconnaître la demande.

Les propositions ci-dessous sont identifiées comme telles lorsqu’elles dépassent
les deux fonctions demandées. Aucun accès à une autre organisation ne doit résulter
implicitement de l’attribution du rôle Client.

## 3. Articulation avec le SI existant

| Sujet | Existant du POC | Évolution nécessaire pour le Client |
|---|---|---|
| Création | Pilote central ou local ; référence générée AAAA-MM-XXXX | Autoriser le dépôt Client avec un formulaire adapté, sans autoriser les autres fonctions de ces pilotes |
| Identification client | Champ descriptif `client` sur l’étude | Définir une relation fiable entre compte, éventuel organisme et étude ; ne pas utiliser un texte libre comme règle d’accès |
| Site de traitement | Site requis dans la création actuelle | Définir le routage des demandes sans site choisi par le Client ; aucune solution technique ni site fictif imposé par ce CDCF |
| Planification | Estimation et fin proposées par RP, double validation | Distinguer échéance souhaitée du Client et échéance communiquée après décision interne |
| Portefeuille | Filtres multiples, tris successifs, fiche détaillée | Réutiliser les principes de lecture avec un contenu et des filtres limités au périmètre Client |
| Historique | Commentaires et décisions internes | Définir les événements communicables ; l’historique interne ne doit pas devenir public par simple réutilisation d’un écran |
| Documents | Réservation, brouillon, versions et validation interne | Toute remise au Client nécessite une règle explicite de publication ; pas d’accès automatique aux brouillons |
| Export | Permissions prévues pour certains profils internes | Ne pas hériter de l’export central ; un éventuel export Client doit avoir son propre périmètre |

Le rôle Client est distinct du champ descriptif « client », du bénéficiaire, du
prescripteur et du contact technique. Une même organisation peut intervenir dans
plusieurs de ces qualités sans que toutes ouvrent automatiquement un droit d’accès.

## 4. Parcours nominal proposé

1. Le Client s’authentifie avec un compte habilité. Le SI connaît son périmètre.
2. Il décrit le besoin et saisit sa date souhaitée. Les champs internes ne sont pas demandés.
3. À confirmation du dépôt, le SI crée l’étude **Ouvert**, attribue sa référence et
   affiche un accusé de réception dans l’interface.
4. Le pilote central retrouve la demande dans son portefeuille, la qualifie et
   la valide : elle passe à **À planifier**.
5. Le pilote local affecte la section et le RP. La planification suit les validations
   existantes ; l’étude passe à **En cours** après accord local.
6. Le Client consulte les informations autorisées : statut, date souhaitée,
   échéance communiquée, dernière mise à jour et éventuelles communications.
7. Une replanification ou un blocage validé actualise le suivi selon les règles de
   publication décidées. Le Client ne modifie pas le plan interne.
8. La clôture interne suit RP → section → pilote local. Une éventuelle réception
   contractuelle par le Client est une fonction différente, à décider.

Le traitement d’une demande refusée, retirée ou incomplète reste à spécifier : le
cycle du POC ne dispose pas d’un circuit complet d’instruction externe pour ces cas.

## 5. Exigences fonctionnelles

| ID | Attendu | Statut | Critère de recette |
|---|---|---|---|
| CL-01 | Accéder avec un compte Client et un périmètre explicite | Nécessaire à la demande | Le Client A ne peut ni consulter ni modifier une étude du Client B, y compris par identifiant direct |
| CL-02 | Créer une étude en décrivant le besoin sans saisir les données réservées aux pilotes/RP | Demandé | Une demande recevable est créée Ouvert avec une référence unique ; charge, fin planifiée et affectation ne sont pas imposées par le Client |
| CL-03 | Recevoir une confirmation de dépôt exploitable | Proposition | L’écran confirme la référence et la date de dépôt, sans laisser croire que le besoin est déjà accepté |
| CL-04 | Consulter son portefeuille actif et terminé | Demandé — organisme confirmé | Les études autorisées sont accessibles même après transfert de site ; les études étrangères restent exclues |
| CL-05 | Filtrer et trier sans ressaisie | Réutilisation proposée | Filtres multivalués par statut, parc et nature autorisés ; tris successifs par date de dépôt/échéance et référence ; filtrage avant pagination |
| CL-06 | Consulter une fiche lisible | Demandé — suivi externe confirmé | La fiche distingue besoin initial, statut et échéance communiquée ; aucune donnée interne non autorisée n’apparaît |
| CL-07 | Identifier les évolutions d’engagement | Proposition | Le Client peut retrouver une précédente échéance communiquée et son explication destinée au Client, sans accéder automatiquement au commentaire interne de replanification |
| CL-08 | Demander une correction du besoin après dépôt | Proposition | La correction ne remplace pas silencieusement un besoin déjà validé ; son instruction et son effet sur l’engagement sont explicites |
| CL-09 | Connaître les actions attendues de lui | Proposition | Une demande de complément indique son objet et son destinataire ; sa réponse ne modifie pas les champs internes du plan |
| CL-10 | Retrouver les études closes | Extension du suivi proposée | La clôture ne supprime pas la consultation de l’historique autorisé ; sa durée de conservation est définie |
| CL-11 | Consulter des livrables remis au Client | Option à valider | Seules les versions explicitement publiées sont accessibles ; réservations, brouillons et avis internes restent exclus |
| CL-12 | Exporter son portefeuille | Option à valider | L’export reprend uniquement les champs et études visibles au Client, sans accès aux archives internes ou aux pointages |

Les notifications, pièces jointes, brouillons de demande et messagerie ne sont pas
réputés existants. Leur intérêt doit être évalué avant ajout au périmètre.

## 6. Données du formulaire de création

| Donnée | Règle proposée | Responsable |
|---|---|---|
| Référence | Générée automatiquement au dépôt, non modifiable | SI |
| Auteur, date de dépôt, organisme | Déduits du compte et des habilitations ; changement contrôlé | SI / administrateur habilité |
| Titre et description du besoin | Obligatoires ; préciser résultat attendu et contexte d’usage | Client |
| Parc concerné | Sélection parmi les parcs autorisés ; traitement du parc inconnu à définir | Client, qualification centrale |
| Bénéficiaire et contact technique | Saisies ou sélection selon référentiels à définir | Client |
| Prescripteur | À distinguer de l’auteur du dépôt et de l’organisme client | Client / pilote central |
| Date souhaitée | Demandée au Client ; présentée comme un souhait, pas un engagement acquis | Client |
| Nature de l’étude | Choix obligatoire parmi les six natures existantes dès le dépôt ; confirmation/correction centrale à la validation | Client puis pilote central |
| Urgence et justification | Expression du besoin proposée ; ne fixe pas automatiquement une priorité P0/P1/P2 | Client puis arbitrage central |
| Priorité du parc et priorité de l’étude | Le Client choisit la priorité de l’étude au dépôt ; la priorité du parc reste issue du référentiel | Pilotes habilités |
| Site, section, RP | Pas de sélection proposée au Client ; traitement du site obligatoire actuel à résoudre | Pilote central puis pilote local |
| Date de début, spécialités/parts | Déterminer s’ils sont connus à l’entrée et qui les complète ; éviter les valeurs fictives pour satisfaire le formulaire actuel | Acteurs internes à désigner |
| Charge et fin planifiée | Exclues de la saisie Client | RP, puis valideurs |

La réutilisation du formulaire interne sans adaptation ferait porter au Client des
informations qu’il ne maîtrise pas. La liste définitive des champs obligatoires
est une décision métier, distincte des contraintes actuelles du POC.

## 7. Restitution des statuts et confidentialité

| État interne | Sens à expliquer au Client | Précaution |
|---|---|---|
| Ouvert | Demande reçue, en cours d’examen | Ne pas annoncer une acceptation ni une date garantie |
| À planifier | Étude acceptée, planification à établir ou à reprendre après transfert | Expliquer qu’il ne s’agit pas d’une nouvelle demande perdue ou d’un rejet |
| En cours | Planification validée, étude active | Ne pas assimiler consommation horaire et avancement technique |
| À replanifier | Engagement en réexamen | Définir quelle date reste affichée et qui approuve la communication au Client |
| Bloquée | Blocage validé en interne | Définir le motif communicable et l’éventuelle action attendue du Client |
| Terminée | Clôture interne validée | Ne pas confondre avec réception des livrables par le Client |

**Règle retenue conformément à CL-D02 :** ne pas exposer les charges individuelles,
pointages, disponibilités, simulations, raisons internes de transfert, noms des
valideurs ou commentaires de travail. Un commentaire destiné au Client doit être
identifié et publié explicitement, pas obtenu en recopiant automatiquement l’audit.

Le suivi détaillé interne n’est pas retenu. Les indices de planification et les
responsables nominatifs ne sont pas inclus dans le suivi externe de base.
Une évolution de cette règle devra être explicitement approuvée.

## 8. Responsabilités et échanges

- **Client :** exprime le besoin et consulte ses études ; répond aux compléments si cette fonction est retenue.
- **Pilote central :** instruit l’entrée, arbitre priorité/site et décide de la validation.
- **Pilote local et chef de section :** affectent et valident dans leurs périmètres existants ; leurs droits ne sont pas transférés au Client.
- **RP :** propose le plan et produit les livrables ; ne reçoit pas automatiquement une fonction de support Client.
- **Administrateur :** gère l’habilitation Client et son rattachement ; ne déduit pas les droits d’un simple libellé d’organisme.
- **Responsable de communication Client :** à désigner pour publier les dates, motifs et livrables.

Un transfert entre sites ne doit pas changer à lui seul la propriété Client de
l’étude. Une réaffectation à un autre Client constitue une décision distincte,
avec contrôle et historique propres.

## 9. Cas limites à instruire

- Compte remplacé ou désactivé, départ d’un salarié, changement d’organisme.
- Étude créée par un pilote pour le compte d’un Client ; reprise du portefeuille existant.
- Plusieurs clients, bénéficiaires ou prescripteurs sur une étude ; confidentialité entre eux.
- Demande déposée deux fois, erreur de parc, besoin hors périmètre ou abandon.
- Modification d’un besoin déjà planifié ; réévaluation de charge et de délai.
- Dépôt sans site, référence métier ou interlocuteur identifié.
- Publication accidentelle d’un commentaire interne et révocation de l’accès à un livrable.
- Demande de retrait alors que des travaux et pointages existent.

## 10. Questions d’approfondissement

| ID | Question | Enjeu |
|---|---|---|
| CL-Q01 | Comment habiliter les personnes d’un organisme et gérer leurs départs ? | Portefeuille organisme confirmé — CL-D01 |
| CL-Q02 | Qui prépare et publie les commentaires et échéances externes ? | Suivi externe confirmé — CL-D02 |
| CL-Q03 | Le Client choisit-il un site ou le pilote central route-t-il toutes les demandes ? | Adaptation de la création actuelle |
| CL-Q04 | Nature, priorité et code budgétaire saisis par le Client au dépôt ; nature confirmée ou corrigée par le central. | Éviter les champs obligatoires inconnus à l’entrée |
| CL-Q05 | Qui peut déposer pour le compte d’autrui et comment rattacher les études déjà créées ? | Reprise des données et délégation |
| CL-Q06 | Comment refuser, demander un complément ou retirer une demande ? | États manquants et retour vers le demandeur |
| CL-Q07 | Qui publie la date engagée et les explications de retard ? La date souhaitée reste-t-elle toujours visible ? | Engagement et communication |
| CL-Q08 | Faut-il des notifications, par quel canal et pour quels événements ? | Service attendu, sans présumer une messagerie existante |
| CL-Q09 | Quels livrables peut-on remettre, à quelle version et après quel accord ? | Publication documentaire |
| CL-Q10 | Une acceptation Client est-elle requise après clôture interne ? | Réception distincte du statut terminé |
| CL-Q11 | Pièces jointes, brouillon de demande et échanges de compléments sont-ils indispensables ? | Périmètre de la première version |
| CL-Q12 | Quel mode d’accès pour les clients externes, quels volumes et quelles exigences d’habilitation ? | Exploitation et sécurité à approfondir |

## 11. Recette métier proposée

1. Habiliter deux organismes distincts et deux personnes du même organisme :
   chacune voit toutes les demandes de cet organisme, mais aucune de l’autre.
2. Déposer une étude ; vérifier référence, statut Ouvert, champs remplis et absence
   d’attribution Client d’une charge, d’un RP ou d’un droit de validation.
3. Retrouver la demande chez le pilote central ; valider, affecter et planifier
   selon le circuit existant. Vérifier chaque information effectivement communiquée.
4. Replanifier avec un commentaire interne et un message externe distinct ; vérifier
   que seul le contenu approuvé pour le Client lui est accessible.
5. Transférer de site ; vérifier que l’étude reste dans le bon portefeuille Client
   et passe à À planifier sans fuite d’informations sur les équipes.
6. Tenter un accès direct, une recherche, un export éventuel et un téléchargement
   éventuel sur l’autre périmètre ; tous doivent respecter la même habilitation.
7. Clôturer ; vérifier conservation de l’historique autorisé et distinction entre
   clôture interne et réception Client si celle-ci est retenue.

## 12. Décisions d’atelier et impacts documentaires

| Décision | État | Réponse / responsable / date |
|---|---|---|
| CL-D01 — Portefeuille | Confirmé | Toutes les demandes de son organisme — utilisateur, 11 septembre 2026 |
| CL-D02 — Profondeur du suivi | Confirmé | Suivi externe : statut, échéance communiquée, commentaires destinés au Client — utilisateur, 11 septembre 2026 |
| Champs de création, routage et instruction | À instruire | |
| Publication des dates, motifs et documents | À instruire | |
| Réception Client, export et notifications | Options à arbitrer | |

Après arbitrage : compléter le socle commun, la matrice des droits, les responsabilités
central/local/administrateur, le modèle d’appartenance Client et les critères de recette.
Le développement nécessitera une évolution contrôlée des droits et du modèle ;
la simple création d’un rôle avec les permissions d’un pilote n’est pas suffisante.

Références : [socle commun](00_SOCLE_COMMUN.md), [pilote central](04_PILOTE_CENTRAL.md),
[administrateur](05_ADMINISTRATEUR.md), [cycle existant](../adr/0007-study-review-workflow.md),
[CDCF historique](../CDCF.md), [index des ateliers](README.md).

## Mise en œuvre du batch 12 — décisions appliquées

Le [batch 12](../BATCH_12.md) implémente le dépôt sans site et le suivi organisme.
Le pilote central choisit le site ; le RP propose l’échéance, transmise au Client
après validation chef de section puis pilote local. Le formulaire inclut le parc.
ADMIN gère organismes, comptes et reprise explicite des études. Les commentaires
externes suivent le plan approuvé ; les commentaires internes restent confidentiels.
Voir [ADR 0008](../adr/0008-client-portal.md), qui précise les questions antérieures.
Les autres options d’atelier restent à arbitrer. Le Super Client est une proposition
du [batch 13](../BATCH_13.md), non une extension déjà active des droits Client.

## Complément — dépôt et jeu de travail Client

Le dépôt Client exige le parc actif concerné, la priorité de l’étude et le code budgétaire. Ces valeurs sont conservées et préremplies pour l’orientation centrale ; le Client ne choisit pas le site.
