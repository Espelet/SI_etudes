# Permissions

## Batch 00
GET /api/v1/health est public et renvoie uniquement un état technique.
La page d'accueil et la documentation OpenAPI ne présentent aucune donnée métier.
Aucun utilisateur, profil persistant ou permission métier n'est implémenté.

## Cible Batch 01
Authentification OIDC/OAuth2, compatible Keycloak. Contrôle backend centralisé
par permission et périmètre ; le frontend ne constitue pas une autorité de sécurité.
Profils : RESPONSABLE_PROJET, OPERATEUR_ATELIER, CHEF_SECTION, CHEF_BE,
PILOTE_LOCAL, PILOTE_CENTRAL. Le pilote central administre fonctionnellement le SI.
La matrice détaillée des actions et périmètres sera définie au Batch 01.
Les changements de profil et de rattachement devront être historisés.
