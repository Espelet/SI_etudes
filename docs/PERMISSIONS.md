# Permissions

## Correction 0027 — propositions et validations d’étude

Le cycle RP → chef de section → pilote local, les indices de replanification,
les blocages proposés par le RP et le transfert central avec reprise du circuit
remplacent les transitions immédiates décrites historiquement ci-dessous.
Voir [ADR 0007](adr/0007-study-review-workflow.md) pour les règles et la recette.


## Cycle de vie — correction 0026

Validation : pilote central. Blocage avec motif, levée et clôture : pilote local.
Planification : RP affecté après validation, hors blocage et clôture. Les statuts
libres sont retirés ; voir [ADR 0006](adr/0006-study-lifecycle.md).

## Création et planification — correction 0025

Le pilote central crée le besoin sur un site sans section ni RP. L’affectation
relève du pilote local (ou chef de section dans son périmètre existant).
Seul le RP affecté renseigne l’estimation et la date de fin planifiée, depuis sa
fiche personnelle. Le PUT général ne permet pas de modifier ces informations.
Voir [ADR 0005](adr/0005-study-intake.md) pour les routes et les contrôles.

## Batch 00
GET /api/v1/health est public et renvoie uniquement un état technique.
La page d'accueil et la documentation OpenAPI ne présentent aucune donnée métier.
Aucun utilisateur, profil persistant ou permission métier n'est implémenté.

## Cible Batch 01
Authentification OIDC/OAuth2, compatible Keycloak. Contrôle backend centralisé
par permission et périmètre ; le frontend ne constitue pas une autorité de sécurité.
Profils : RESPONSABLE_PROJET, OPERATEUR_ATELIER, PILOTE_LOCAL, PILOTE_CENTRAL. Le pilote central administre fonctionnellement le SI.
La matrice détaillée des actions et périmètres sera définie au Batch 01.
Les changements de profil et de rattachement devront être historisés.

## Batch 04 — `planning.manage`

| Profil effectif | Consultation du plan et saisie des capacités |
| --- | --- |
| PILOTE_CENTRAL | Tous sites et sections |
| PILOTE_LOCAL | Site de rattachement |
| RESPONSABLE_PROJET, OPERATEUR_ATELIER | Refus |

Un rattachement manquant interdit le pilotage local. Les routes `/planning/overview`
et `/planning/load-plan` consultent les études du périmètre. `/planning/team`
donne accès aux profils des personnes du périmètre, y compris sans étude, et
permet de modifier uniquement leur plafond journalier, leurs spécialités et
leurs pourcentages. `/planning/team/{id}/months/{date}` règle leur disponibilité
mensuelle. Chaque modification est historisée. Ces routes ne permettent pas
de modifier le rôle, l'identité, l'activation ni le rattachement des personnes.
Chaque route contrôle la permission côté backend, y compris en test de rôle.
Pour le seul pilote central en mode développement, la simulation utilise le site
de démonstration, sans changer son profil.
Le bouton de préparation crée des études fictives affectées à son identité afin
de tester le pointage et la capacité. Les comptes locaux ordinaires conservent
leur périmètre de rattachement. La route POST `/users/me/test-data` est interdite
hors mode de test et aux autres utilisateurs.

## Batch 05 — aide à l’affectation

`studies.manage` autorise la consultation des recommandations et la confirmation
explicite. Le pilote local accède uniquement aux études et responsables de son
site ; le pilote central peut intervenir sur tous les sites. Les autres profils
sont refusés. Les routes ordinaires de lecture et modification d’études vérifient
aussi ce périmètre. Le choix ne peut viser qu’un RP actif, du même site, rattaché
à une section active et possédant toutes les spécialités requises.

La migration 0010 supprime `CHEF_BE` et `CHEF_SECTION`, remplace ces rôles par
`PILOTE_LOCAL` et historise chaque conversion. Identités, rattachements et
spécialités sont conservés. Les anciens chefs de section ont désormais accès
à tout leur bureau, conformément à la fusion demandée. Un rattachement site
manquant reste à compléter par le pilote central.

Évolution des batches 04/05 : `GET /studies/creation-options` et
`POST /planning/assignment-preview` exigent `studies.manage`. Les options locales
sont limitées au site du pilote ; un site extérieur est refusé en simulation et
en création. La simulation ne modifie aucune donnée, y compris la priorité
du parc. La création explicite passe par les contrôles et l’audit des études.

## Contrôle hebdomadaire et filtres de pilotage

La permission `planning.manage` autorise la lecture et la confirmation des
contrôles hebdomadaires : pilote local sur les RP actuellement rattachés à son
site ; pilote central sur tous les sites. Les RP et opérateurs ne contrôlent
pas leurs propres pointages. Le pilote ne modifie pas les pointages dans cet
écran. Le site de démonstration reste utilisé par l’admin simulant le rôle local.

`/planning/filter-options` remplace les listes globales dans les filtres d’études.
Les sites, sections et RP sélectionnables sont limités au même périmètre que les
résultats. `/planning/overview` et `/planning/load-plan` refusent les identifiants
hors périmètre même s’ils sont transmis directement par un client.

## Correction : chef de section à double fonction (0012)

`CHEF_SECTION` est rétabli avec l’union des permissions RP et pilote local.
Il travaille sur ses études affectées et pointe ses heures dans « Mes études
et pointages ». Il pilote les études, l’équipe, les capacités et les contrôles
hebdomadaires de sa section uniquement. Il peut être choisi comme responsable
et figure dans les calculs de charge et de disponibilité.

Le site et la section sont obligatoires et cohérents. Les options de filtres,
les listes d’études, la création, les simulations, les capacités et les contrôles
vérifient le périmètre côté serveur. Un identifiant d’une autre section, même du
même site, ne permet pas de consulter ou modifier ses informations. Les parcs
et compétences restent des référentiels transverses nécessaires à l’activité.

La migration 0012 recrée le rôle ; elle ne réattribue pas automatiquement les
comptes auparavant fusionnés. L’admin choisit explicitement Chef de section et
son rattachement dans Utilisateurs. Chef de BE reste supprimé. En test de rôle,
l’admin utilise la section de démonstration sans modifier ses caractéristiques.

## Batch 06

`documents.manage` : RP sur ses études affectées ; chef de section sur sa section ;
pilote local sur son site ; pilote central tous sites. Opérateur atelier refusé.
Les types documentaires utilisent `references.read` / `references.manage`.
`workforce.manage` : pilote local et central uniquement. Cette permission est
exigée pour consulter l’équipe, modifier les profils et les capacités mensuelles
ou par période. Le chef de section conserve les calculs de charge mais ne peut
pas consulter cet onglet ni modifier la maquette.

Correction documentaire (migration 0014) : RP et chef de section réservent et
gèrent les versions ; pilote local consulte les numéros de son site uniquement ;
pilote central sans accès aux réservations ni à leur historique détaillé.
L’auteur d’une réservation peut **Libérer** son numéro avec un motif. Le numéro
reste historisé, n’est pas réattribué et ne peut plus recevoir de version.

## Batch 07 — Validation documentaire

`documents.validate` autorise le chef de section à rendre le premier avis sur
sa section, puis le pilote local à valider ou refuser sur son site. Le pilote local
peut télécharger les versions mais ne réserve pas et ne les modifie pas. Le pilote
central reste sans accès. Soumission et diffusion exigent `documents.manage`.
Le service vérifie le périmètre et l’étape à chaque action, y compris en simulation.

La sauvegarde du dernier brouillon exige `documents.manage` et le même périmètre
que la création de versions. Elle est refusée après soumission ou libération,
et pour une version ancienne. Les pilotes locaux ne peuvent pas éditer un brouillon.

## Batch 09 — ADMIN et PILOTE_CENTRAL

ADMIN reprend les permissions historiques de l’administrateur. PILOTE_CENTRAL
perd users.read, users.manage, references.manage et audit.read ; il conserve
les permissions métier multisites et references.read. steering.central est
accordée à ADMIN et PILOTE_CENTRAL. Seul ADMIN peut tester les rôles en développement.
Les deux profils réels restent sans documents.read/manage/validate. Voir BATCH_09.md.

## Correction du périmètre pilote central (0017)

PILOTE_CENTRAL n’accède plus au contrôle hebdomadaire, à Équipe et capacités,
ni à l’aide à l’affectation locale. Les liens et accès directs sont bloqués.
`time_reviews.manage` et `assignments.manage` sont réservées à ADMIN, PILOTE_LOCAL
et CHEF_SECTION ; `workforce.manage` est retirée du PILOTE_CENTRAL. Les indicateurs
capacitaires et le plan de charges centraux restent accessibles, ainsi que la
création des études. L’aide centrale du batch 10 n’est pas implémentée.

## Batch 10 — comparaison consultative des sites

steering.central autorise ADMIN et PILOTE_CENTRAL à appeler
POST /planning/central/site-preview. Aucun droit d’écriture supplémentaire.
La migration 0021 retire simulation.central et les anciennes routes de scénarios.

Complément batch 10 : les agrégations site/spécialité, site/parc et site/nature restent
sous steering.central. PATCH /studies/{id}/nature exige studies.manage et les contrôles
site/section habituels. Le classement est historisé et ne donne aucun droit de plus.

Ventilation des études (0020) : studies.distribute est accordée à ADMIN, PILOTE_LOCAL
et CHEF_SECTION. PUT /studies/{id}/distribution exige cette permission avant lecture
et applique le périmètre site/section. PILOTE_CENTRAL et RP consultent les répartitions
via leurs vues autorisées sans pouvoir les modifier. La ventilation est historisée.

## Batch 11 — exports.read

ADMIN, PILOTE_LOCAL et PILOTE_CENTRAL peuvent exporter les données métier. Le périmètre
local est vérifié côté serveur, y compris les filtres explicites et le mode test.
La permission permet la portabilité des utilisateurs et pointages sans ouvrir leurs
écrans d’administration/contrôle. Le central conserve l’exclusion documentaire : aucune
réservation, version ou décision n’est exportée sans documents.read. Le journal technique
transverse audit_logs est exclu ; les traces d’export sont réservées aux droits d’audit.

### Consultation et saisie hebdomadaire personnelles

`GET/PUT /time-week` réutilisent `time_entries.manage` : uniquement les pointages de
l’identité connectée, y compris en mode test de rôle. Le chef de section reste limité
à sa section. Le commentaire et l’état du contrôle affichés sont ceux de cette identité ;
aucune permission de contrôle d’équipe supplémentaire n’est accordée. Affectation,
plafond quotidien et absence de dates futures sont contrôlés par le backend.

## Batch 12 — CLIENT

| Action | Droit et périmètre |
|---|---|
| Déposer et lire le portefeuille externe | client.portal et rôle CLIENT ; organisme actif rattaché au compte |
| Lire sa propre identité | users.self |
| Orienter une demande Client | studies.manage ; PILOTE_CENTRAL ou ADMIN |
| Administrer organismes et comptes | ADMIN, permissions administratives existantes |
| Rattacher une étude historique | users.manage ; confirmation explicite, étude sans organisme |
| Proposer échéance et commentaire externe | RP affecté, circuit de proposition existant |
| Publier date et commentaire | Automatiquement lors de l’accord final du pilote local, après chef de section |
| Lire données internes, documents ou exports | Aucun droit Client |

Le Client ne reçoit pas studies.manage, studies.read.assigned, exports.read ou
une permission documentaire. Les options et réponses du portail excluent les
données internes. Désactivation du compte ou de l’organisme retire l’accès.
En test de rôle ADMIN, seul DEMO_CLIENT est utilisé, sans héritage des droits ADMIN.
Voir [ADR 0008](adr/0008-client-portal.md) et [BATCH_12.md](BATCH_12.md).

## Complément — dépôt et jeu de travail Client

Le dépôt Client exige le parc actif concerné, la priorité de l’étude et le code budgétaire. Ces valeurs sont conservées et préremplies pour l’orientation centrale ; le Client ne choisit pas le site.

## Batch 13 — SUPER_CLIENT

SUPER_CLIENT dispose de users.self, client.transverse et client.export uniquement.
Le rôle est attribué par ADMIN, sans rattachement interne ni organisme unique.
Il consulte les études externes actives de tous les organismes actifs. Les études
terminées ou sans organisme sont absentes, y compris par identifiant direct.
Les routes d’export et de revue recontrôlent la sélection complète côté serveur.
Aucune fonction de dépôt ou de pilotage n’est héritée. La projection est celle du
Client, augmentée de l’organisme et des alertes calculées sur les seules données
externes. ADMIN peut tester ce rôle en développement ; les autres profils ne
peuvent pas demander cette identité via un en-tête. Voir BATCH_13.md.
