# Batch 09 — Pilotage central et séparation ADMIN

Le batch 08 est explicitement sauté sur demande utilisateur. Le batch 09 dépend
uniquement du batch 04 ; aucune fonction atelier ou simulation du batch 10 n’est ajoutée.

## Rôles et migration 0016

ADMIN porte l’administration des utilisateurs, des référentiels, l’audit et les
outils de test de profils en développement. Il conserve les droits métier multisites
antérieurs de l’administrateur pour assurer la continuité des usages ; ses accès
documentaires restent possibles uniquement sous un profil de test habilité.

PILOTE_CENTRAL conserve le pilotage multisites, la création et l’affectation des
études, les capacités et les contrôles hebdomadaires. Il ne peut plus administrer
les utilisateurs ou les référentiels, consulter l’audit administratif, réserver ou
consulter des documents, ni emprunter un autre rôle. Les interfaces et les contrôles
backend appliquent cette séparation. Les options de filtres restent multisites.

La migration crée ADMIN, copie les permissions historiques du pilote central puis
retire les quatre permissions administratives du PILOTE_CENTRAL. La nouvelle
permission `steering.central` réserve les consolidations aux deux profils centraux.
Les comptes PILOTE_CENTRAL existants sont convertis en ADMIN pour préserver l’accès
administrateur, sans changer identité, rattachements ou credentials. Chaque conversion
est historisée. L’administrateur attribue ensuite PILOTE_CENTRAL aux comptes métier
souhaités, en conservant au moins un ADMIN actif (protection existante).

Le bootstrap crée désormais un ADMIN sans mot de passe en base. Le nom de connexion
de développement historique reste utilisable. `scripts/init-dev-identity.py` connaît
les deux rôles ; `scripts/migrate-dev-roles.py` adapte l’export local existant sans
changer les secrets. Le realm Keycloak actif n’est pas réimporté automatiquement :
PostgreSQL reste l’autorité des permissions de l’application, pas les rôles du jeton.

## Indicateurs et filtres

Le pilote central dispose de Pilotage (période libre) et Plan de charges (aujourd’hui
jusqu’à la dernière échéance planifiée). Les filtres existants couvrent site, section,
responsable, parc et priorité du parc, spécialité, client, bénéficiaire, priorité,
statut, RAC, innovation, dates, charges et recherche ; les tris restent disponibles.

Les vues consolident nombre d’études, non terminées, terminées, bloquées, retards,
replanifications, charges consommées, heures pointées sur la période et reste connu.
Les tableaux présentent les charges par site et spécialité ainsi que la capacité.
Les cartes par parc ajoutent priorité, retards et replanifications. Le plan expose
charge projetée, surcharge par site/spécialité, nombre de responsables et de jours
en surcharge, avec le détail chronologique existant. Un site sans étude mais doté
d’une capacité apparaît également dans la consolidation.

Calcul : capacité du lundi au vendredi, plafond journalier × taux mensuel × part
spécialité éventuelle. La charge prévisionnelle reprend le reste positif connu des
études non terminées, réparti jusqu’à l’échéance ; une étude échue est reportée au
premier jour ouvré à venir. Les études sans estimation sont signalées, pas estimées
artificiellement. Les filtres de portefeuille réduisent la demande mais ne retirent
pas la capacité des personnes du périmètre site/section/RP sélectionné.

Sans ventilation des heures entre compétences d’une étude, chaque spécialité montre
la totalité de la demande des études qui la requièrent : ces lignes ne sont pas
additionnables. La surcharge par spécialité est donc indicative. Les données
économiques et la date effective de livraison ne sont pas enregistrées actuellement :
les gains et le taux réel de livraison à l’heure sont `null`, présentés comme
non disponibles. Les retards des études ouvertes restent calculés et visibles.

## API et architecture

GET `/planning/central/overview?start_date=...&end_date=...` et
GET `/planning/central/load-plan`, avec les filtres partagés. Router → CentralService
→ services de reporting/capacité existants → repositories. Aucune nouvelle table
d’indicateurs ni copie persistée ; PostgreSQL demeure la source métier.

Fichiers concernés : migration 0016 ; contexte d’authentification, bootstrap et
services utilisant le mode de test ; central.py, reporting.py, schemas.py et router.py
du domaine planning ; AdminLayout, LocalWorkspace, ReportWorkspace ; scripts identity ;
tests backend, API et frontend centraux, tests de migration et scénario Playwright.

## Recette

1. Lancer `make up-dev-admin` : appliquer 0016, se reconnecter au compte existant.
2. Vérifier son rôle ADMIN et l’accès Utilisateurs/Référentiels/Historique.
3. Tester PILOTE_CENTRAL via le sélecteur, ou créer un compte avec ce rôle.
4. Vérifier l’absence d’administration et de documents ; afficher plusieurs sites,
   filtrer un parc puis un site ; contrôler les sommes avec les études du tableau.
5. Ouvrir Plan de charges : vérifier la capacité, les surcharges et les regroupements.
6. Vérifier qu’un pilote local ou chef de section reçoit HTTP 403 sur les endpoints
   centraux et que le pilote central reçoit HTTP 403 sur les fonctions administratives.

## Vérifications et limites

Tests unitaires backend : permission centrale, sites avec capacité mais sans études,
parts de spécialité, régressions documentaires et locales. Scénario API ajouté pour
la séparation des droits, la consolidation de deux sites et le filtre site. Scénario
frontend ajouté pour les groupes et la navigation centrale. Test de migration
adapté à six rôles et 42 associations de permissions. Scénario Playwright ajouté
pour le changement ADMIN → PILOTE_CENTRAL.

La montée et le retour de migration sont vérifiés en SQL hors ligne. La recette
PostgreSQL et Playwright doit encore être exécutée avec Docker : le moteur est
inaccessible depuis cet environnement. Le batch reste en attente de cette recette.

Vérifications réalisées : 25 tests frontend passent ; 26 tests backend ciblés
validés (dont trois cas centraux). Ruff, formatage, mypy, ESLint, TypeScript et
build frontend passent ; SQL de montée jusqu’à 0016 et de retour 0016 → 0015 généré.
La relance de toute la suite backend hors bac à sable a été rejetée par la revue
automatique pour limite d’utilisation atteinte. Elle n’a pas été contournée.

### Correction du démarrage sur une base existante

La migration 0016 renseigne désormais explicitement `audit_logs.id` avec
`gen_random_uuid()` à la montée et au retour. Le défaut UUID du modèle SQLAlchemy
est un défaut Python, non un défaut PostgreSQL : les insertions SQL directes ne
l’appliquent pas. L’omission empêchait la migration dès qu’un profil à convertir
existait. Un test d’intégration couvrant un utilisateur existant dans les deux
sens est ajouté ; les SQL générés et le typage sont vérifiés. Exécution Docker
non vérifiée ici : accès au socket refusé, y compris après tentative autorisée.

## Correction du périmètre pilote central (0017)

PILOTE_CENTRAL n’accède plus au contrôle hebdomadaire, à Équipe et capacités,
ni à l’aide à l’affectation locale. Les liens et accès directs sont bloqués.
`time_reviews.manage` et `assignments.manage` sont réservées à ADMIN, PILOTE_LOCAL
et CHEF_SECTION ; `workforce.manage` est retirée du PILOTE_CENTRAL. Les indicateurs
capacitaires et le plan de charges centraux restent accessibles, ainsi que la
création des études. L’aide centrale du batch 10 n’est pas implémentée.
