# Batch 06 — gestion documentaire

Le menu **Documents** est accessible aux RP et chefs de section pour réserver
et gérer les versions, et au pilote local en consultation sur son site.
Le pilote central n’accède pas aux réservations ni aux traces documentaires
via l’historique général. Il conserve l’administration des types documentaires.
Les contrôles d’accès sont effectués côté serveur.

## Réservation et versions

Choisir une étude puis « Réserver un numéro documentaire ». Saisir un type,
un titre, une description facultative et le motif de réservation. La
confirmation réserve un numéro global `DOC-00000001` et crée la version 1.
Le numéro provient d’une identité PostgreSQL, ne dépend pas d’un comptage côté
client et reste identique au fil des versions. Des trous dans la séquence sont
possibles après annulation de transaction ; les numéros ne sont pas réutilisés.

« Nouvelle version » préremplit le titre et la description. Le motif est
obligatoire. Les versions précédentes restent consultables et immuables.
Le serveur vérifie la dernière version attendue ; deux modifications concurrentes
ne peuvent pas écraser la même version. L’unicité (document, version) est garantie
par une contrainte PostgreSQL et les écritures sont sérialisées sous le verrou
transactionnel commun. La réservation et chaque version sont historisées avec
l’utilisateur, la date et les données structurées.

## Types paramétrables

Cinq types initiaux : plan de définition, gamme opératoire, plan de contrôle,
dossier de réparation et de contrôle, document RAC. Le pilote central peut
créer d’autres types dans « Référentiels et parcs → Types documentaires ».
Les règles des référentiels utilisés s’appliquent : pas de désactivation d’un
type déjà employé. Les rattachements étude/type/numéro ne sont pas modifiables
via les routes de création de versions.

## API et données

- `GET/POST /studies/{id}/documents` : liste et réservation avec version initiale.
- `POST /documents/{id}/versions` : nouvelle version, avec `expected_version`.
- `GET/POST/PUT /document-types` : référentiel (PUT avec identifiant).
- Migration 0013 : `document_types`, `document_numbers`, `study_documents`,
  `document_versions`, permissions `documents.manage` et `workforce.manage`.

`documents.manage` est réservée aux RP et chefs de section. `documents.read`
est accordée aux RP, chefs de section et pilotes locaux. Le périmètre de l’étude
est vérifié en complément. Le pilote central ne possède aucune des deux permissions. Les opérateurs
atelier n’y ont pas accès à ce batch.

## Accès à l’équipe et aux capacités

`workforce.manage` est réservée aux pilotes locaux et centraux. Le chef de
section n’a plus le menu, ne peut pas charger `/planning/team` ni modifier les
profils, taux mensuels ou anciennes capacités par période. Les options de
sélection des RP ne contiennent plus les plafonds et mois capacitaires.
Les calculs de pilotage et d’affectation utilisent toujours les capacités en
interne dans son périmètre de section ; cela ne donne pas accès à leur saisie.

## Recette, fichiers et limites

Réserver deux documents et vérifier leurs numéros distincts ; ajouter une version
et vérifier la conservation de la précédente et du numéro ; vérifier le conflit
sur une version périmée ; tester un RP non affecté et un chef hors section ;
créer un type documentaire ; vérifier les traces et le refus d’accès aux capacités.

Fichiers principaux : module backend `documents` (modèles, schémas, repository,
service, router), migration 0013, référentiels et permissions ; interface
`DocumentWorkspace.tsx`, navigation, tests et documentation.

Ce batch gère les identifiants et les versions de fiches documentaires structurées.
Il n’inclut pas les pièces jointes binaires, la génération DOCX/PDF ou le workflow
de validation, réservé au batch 07. Aucun fichier opérationnel n’est importé.

Déploiement : `make up-dev-admin` applique les migrations au démarrage. La recette
PostgreSQL et navigateur se lance avec `make test-backend`, `make check-migrations`
et `make test-e2e`. L’accès au socket Docker est refusé dans l’environnement de
l’agent ; ces validations réelles restent à exécuter.

Validation locale : 20 tests frontend et 10 tests backend ciblés réussis ; lint,
typage, formatage et build frontend réussis. Génération SQL hors connexion
jusqu’à 0013 réussie. Tests d’intégration de réservation/version/périmètre et
scénario E2E documentaire ajoutés, mais non exécutés faute d’accès Docker.

## Libération d’une réservation (0014)

L’auteur peut libérer un numéro dont il n’a finalement pas besoin, tant qu’il
conserve son droit de gestion et l’accès à l’étude. Le bouton **Libérer** demande
un motif et une confirmation. `POST /documents/{id}/release` contrôle l’auteur,
le périmètre et l’état. Le numéro passe à l’état libéré ; la date et le motif
sont conservés. La trace `document_released` conserve l’état avant/après.
Les versions antérieures restent consultables. Une nouvelle version ou une
seconde libération est refusée (409). Le numéro n’est pas réattribué : cette
libération annule son utilisation prévue sans effacer sa traçabilité.

La migration 0014 ajoute released_at/release_reason à document_numbers et
sépare les permissions de consultation et gestion. Les anciens numéros restent
réservés. Le pilote central ne peut ni consulter, ni réserver, ni libérer ; les
traces documentaires sont exclues de son historique général et les requêtes
explicitement ciblées sur ces traces sont refusées.

Validation de la correction 0014 : 22 tests frontend et 11 tests backend ciblés
réussis ; lint, typage et build réussis ; SQL de migration généré hors connexion.
Les tests PostgreSQL et E2E adaptés aux nouveaux droits restent à exécuter avec
`make test-backend`, `make check-migrations` et `make test-e2e`.
