# Batch 05 — aide à l’affectation

L’entrée « Aide à l’affectation » permet au pilote local ou central de saisir
un besoin avant toute création : parc, priorité d’étude, priorité de parc,
compétences, charge estimée, date souhaitée et date planifiée facultative.
Le site et le début prévisionnel précisent le périmètre de calcul. La priorité
du parc est préremplie depuis le référentiel ; une autre valeur simule un
scénario sans modifier ce référentiel.

Le calcul ne crée aucune étude et n’affecte personne. « Préparer l’étude avec… »
transmet les paramètres et le candidat au formulaire complet du batch 04.
Le pilote complète les informations administratives et le statut avant de
confirmer la création. Le serveur revalide les références, le responsable,
ses compétences et son rattachement. La capacité reste indicative et n’est
pas réservée. La priorité de parc effective reste celle du référentiel.

## Calcul explicable

- Candidats : RP actifs du site de l’étude ; toutes les spécialités requises
  et un rattachement à une section active du même site sont nécessaires.
- Horizon : prochain jour ouvré à partir d’aujourd’hui ou du début de l’étude,
  jusqu’à la fin planifiée, à défaut la fin souhaitée. Si l’échéance est dépassée,
  une alerte l’indique et le calcul porte au minimum sur le prochain jour ouvré.
- Capacité : lundi à vendredi, plafond journalier (7,6 h par défaut) × disponibilité
  mensuelle (100 % si non renseignée) × somme des parts des spécialités requises.
  Sans spécialité requise, toute la capacité est utilisable.
- Charge existante : reste positif des autres études non terminées du RP,
  réparti uniformément sur leurs jours ouvrés. L’étude examinée est exclue pour
  éviter le double comptage. Les études sans estimation sont signalées.
- Disponibilité : capacité moins charge existante ; la fin estimée accumule
  uniquement les disponibilités journalières positives dans l’horizon.
- Expérience parc : nombre d’autres études actuellement affectées sur ce parc,
  terminées comprises, et heures consommées. C’est un indicateur observé,
  pas une qualification certifiée ni un historique exhaustif des anciens RP.
- Score sur 100 : 50 points pour la couverture des spécialités ; de 25 à 40
  points pour la couverture du reste à faire par la disponibilité ; le solde
  (10 à 25 points) pour l’expérience parc, plafonnée à cinq études.
  La moyenne des urgences normalisées de l’étude (rang) et du parc (P0 à P6)
  augmente le poids de la capacité. Les composantes sont affichées.
- Ordre : candidats admissibles, puis charges connues, puis score décroissant ;
  nom et identifiant départagent les égalités.

Les pourcentages de spécialité ne précisent pas la répartition de l’effort d’une
étude entre disciplines : toute la charge existante est déduite par prudence.
Les congés et jours fériés ne sont pas modélisés. Un manque de capacité n’interdit
pas une décision humaine, mais impose d’envisager une replanification. Une
spécialité manquante interdit la confirmation. L’horizon cible est limité à dix ans.

## Décision et permissions

`POST /api/v1/planning/assignment-preview` reçoit les paramètres et renvoie
les candidats sans aucune écriture. Toutes les études existantes sont prises
en compte dans la charge : aucune n’est exclue comme étude cible. Modifier les
paramètres rend les propositions affichées inutilisables jusqu’au recalcul.
`GET /api/v1/studies/creation-options` fournit les références actives et les RP
du périmètre. `POST /api/v1/studies` crée et affecte après confirmation explicite,
avec la trace `created` habituelle contenant tous les paramètres persistés.

Les anciennes routes d’affectation par identifiant restent compatibles pour
les clients existants ; elles ne constituent plus le parcours de l’interface.

Les permissions sont contrôlées côté serveur et le pilote local reste limité à
son site, y compris sur les routes de consultation et modification des études.

## Fusion des profils

La migration Alembic `0010` convertit `CHEF_BE` et `CHEF_SECTION` en
`PILOTE_LOCAL`, avec une trace par utilisateur, puis supprime les deux rôles et
leurs permissions. Les identités, spécialités et rattachements sont conservés.
L’ancien chef de section peut désormais piloter tout son site. Le downgrade
restaure les définitions des rôles sans annuler les changements de profils,
afin de ne pas écraser des décisions intervenues depuis la migration.

Le générateur Keycloak ne crée plus les deux rôles. Pour un export local existant :

```bash
python3 scripts/migrate-dev-roles.py
```

Ce script conserve les comptes et mots de passe et modifie uniquement l’export
local. Un Keycloak déjà initialisé n’est pas réimporté automatiquement ; les
permissions applicatives reposent sur les profils PostgreSQL migrés.

## Recette et fichiers

`make up-dev-admin` reconstruit les services et applique les migrations au
démarrage du backend. « Préparer les données de test » ajoute deux RP synthétiques
sans identifiants de connexion au bureau de démonstration. L’admin conserve ses
propres caractéristiques et peut utiliser l’assistant, directement ou en test
du rôle pilote local.

Vérifier : plusieurs propositions ; détail du score ; aucun changement avant
confirmation ; reprise des paramètres et du RP ; création complète et trace ;
invalidation des propositions après modification du besoin ; refus hors site ; absence
des anciens profils dans les choix.

Fichiers principaux : `planning/assignment.py`, `planning/router.py`, services
et repository d’études, `0010_local_roles.py`, `seed_demo.py`, générateur et script
de migration des rôles, `AssignmentWorkspace.tsx`, navigation et tests associés.

Validation locale : 15 tests React, 5 tests backend ciblés (calcul, configuration
et gestion d’erreur de connexion), lint, typage, formatage et build frontend.
Cette évolution ne modifie pas le schéma de données et ne nécessite pas de
nouvelle migration.
Les tests d’intégration couvrent la confirmation, les conflits, le périmètre,
les données admin et la migration des rôles. Leur exécution PostgreSQL, ainsi
que la recette E2E, reste à réaliser avec `make test-backend`,
`make check-migrations` et `make test-e2e` : l’accès au socket Docker est refusé dans cet environnement.
