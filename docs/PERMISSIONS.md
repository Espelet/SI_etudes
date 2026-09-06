# Permissions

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
