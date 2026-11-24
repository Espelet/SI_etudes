# Batch 12 — Profil Client et portefeuille de l’organisme

**Implémenté — migration 0028.** Les résultats de recette et limites sont indiqués
ci-dessous. Le lot ne vaut pas homologation du POC en production.

Références : [CDCF Client](CDCF_PROFILS/07_CLIENT_CIBLE.md),
[ADR 0008](adr/0008-client-portal.md), [roadmap](ROADMAP.md).

## Décisions mises en œuvre

- Portefeuille de toutes les études de l’organisme, quel que soit leur auteur.
- Dépôt sans site : titre, description, **parc concerné**, **priorité de l’étude**, **code budgétaire**, bénéficiaire, contact
  technique et date souhaitée. Le pilote central choisit le site.
- Référence automatique AAAA-MM-XXXX et statut Ouvert au dépôt.
- Qualification centrale puis validation d’entrée distincte ; affectation locale
  et circuit RP → chef de section → pilote local conservés.
- Échéance proposée par le RP transmise automatiquement au Client à la validation
  finale locale. Une proposition refusée ou en attente ne remplace pas cette date.
- Commentaire externe facultatif associé à la proposition, publié après le même
  accord. Les commentaires internes ne sont jamais copiés dans le portail.

## Interfaces

### Client

À la connexion, le profil CLIENT voit le portefeuille de son organisme et le
bouton « Déposer une étude ». Le tableau comporte référence/titre, parc, statut,
date souhaitée et échéance communiquée. Filtres multivalués par statut, parc et
nature, tri par dépôt/échéance/référence, pagination après filtrage. La fiche
présente le besoin initial et les communications publiées.

Les charges, pointages, capacités, noms de responsables/valideurs, indices,
historiques internes et documents sont exclus des réponses API. Une échéance
absente est indiquée « Non communiquée ». Pendant réexamen, la dernière date
approuvée est conservée et explicitement présentée comme telle.

### Pilote central et acteurs de production

Le portefeuille central réunit aussi les dépôts sans site. Le central ouvre leur fiche et
clique sur « Valider l’étude », choisit le site et la nature, puis confirme.
Orientation et validation sont enregistrées ensemble ; l’étude rejoint le
portefeuille au statut « À planifier ». Priorité et budget déposés sont conservés.
Les demandes non qualifiées ne créent pas de charge.

Le RP dispose d’un commentaire Client distinct dans sa proposition. Les valideurs
voient ce texte ; l’accord final publie date et commentaire atomiquement.
Transfert et clôture conservent le rattachement organisme et son suivi externe.

### ADMIN

- Référentiels : créer/modifier/désactiver les organismes clients.
- Utilisateurs : attribuer CLIENT et un organisme actif, sans site/section/compétences.
- En bas de Utilisateurs : rechercher une étude existante, choisir l’organisme et
  confirmer l’ouverture de son suivi externe. Une étude déjà rattachée ne peut
  pas changer d’organisme par cette action.
- En développement : « Préparer les données de test » puis « Tester le profil :
  Client ». DEMO_CLIENT est utilisé sans modifier le profil ADMIN réel.

## Backend et persistance

| Route | Droit / périmètre |
|---|---|
| GET /client/options | CLIENT et organisme actif ; liste des parcs actifs |
| GET/POST /client/studies | CLIENT, organisme déterminé par le serveur ; lecture/dépôt |
| GET /client/studies/{id} | Même organisme ; réponse externe dédiée |
| GET /client-intake | ADMIN ou PILOTE_CENTRAL |
| PUT /client-intake/{id} | ADMIN ou PILOTE_CENTRAL ; demande non encore orientée |
| GET/POST/PUT /client-organizations | Administration des organismes, ADMIN |
| PUT /client-links/{id} | ADMIN ; rattachement historique explicite |

Les routes sont préfixées par `/api/v1`. Le rôle CLIENT reçoit users.self et
client.portal, sans permission de pilote, d’export ou de documentation.
La consultation d’une ancienne affectation RP n’autorise pas un compte devenu
CLIENT à lire la fiche interne.

Migration 0028 : client_organizations, client_communications, organization_id sur
studies/user_profiles, communicated_end_date, site temporairement
nullables. Aucun rapprochement sur le texte client ; les études existantes restent
sans accès Client jusqu’au rattachement explicite. Aucune donnée réelle ni aucun
compte ou mot de passe par défaut n’est ajouté par la migration.

L’archive CSV interne inclut les nouvelles tables et les liens dans son périmètre.
L’exclusion documentaire centrale demeure. Le downgrade exige des études orientées
et la résolution préalable des profils CLIENT ; il supprime les données spécifiques
Client et reste réservé à une base de test après sauvegarde.

## Recette

- Tests PostgreSQL : organisme partagé, isolement d’un tiers, refus des champs
  internes, orientation réservée au central, validation sans site refusée,
  publication seulement après accord final, refus de replanification conservant
  la date précédente, nouvelle date approuvée, transfert conservant le portefeuille,
  désactivation, reprise historique explicite et ancienne affectation RP non exploitable.
- Exports des demandes sans site et refus d’export Client vérifiés.
- Migration aller-retour et comparaison Alembic/modèles vérifiées.
- Frontend : 64 tests passants, typage, lint et compilation validés.
- Backend : suite complète avant dernier ajout de recette : 100 tests passants,
  12 échecs également présents sur la version antérieure. Comparaison Git HEAD :
  98 passants, 13 échecs ; l’échec d’export lié à l’indice de planification est corrigé.
  Les autres échecs historiques concernent des anciens parcours de planification,
  le jeu de démonstration et le pointage. La suite globale n’est donc pas déclarée verte.
- Typage et lint du code applicatif, migrations et tests Client validés. Le typage
  global des anciens tests conserve six erreurs préexistantes dans les tests de
  simulation et workflow, hors des fichiers de ce lot.
- Recette ciblée finale : **7 tests PostgreSQL passants**, incluant les deux tests
  Client, le workflow, les exports et les migrations.
- Test navigateur Chromium : **1 test passant**, `e2e/client.spec.ts`, dépôt Client
  puis orientation centrale. Exécuté sur une base et un réseau Docker isolés, avec
  origine localhost et OIDC synthétique (Web Crypto/PKCE exige un contexte sécurisé).
  Aucune exemption de sécurité n’a été ajoutée au portail applicatif.

## Fichiers principaux

- `backend/app/modules/clients/` : modèles, schémas, service, repository, routes.
- `backend/alembic/versions/0028_client_portal.py` et registre des modèles.
- Domaines studies/users/administration : organisme, droits, publication et rattachement.
- Domaine exports et calculs de planning : compatibilité avec les demandes non qualifiées.
- `backend/app/seed_clients.py` et intégration à `seed_demo.py`.
- `frontend/src/admin/ClientWorkspace.tsx`, `ClientIntakeWorkspace.tsx`,
  `ClientOrganizationLink.tsx`, navigation, formulaire utilisateur et workflow RP.
- Tests Client, attentes de migrations/rôles/démonstration et recette navigateur.
- `docker-compose.test.yml` : navigateur dans le réseau du frontend avec origine
  localhost, pour le contexte sécurisé nécessaire à PKCE sans exemption navigateur.

## Limites et suite

Pas de notifications électroniques, pièces jointes, export Client, réception
contractuelle, livraison documentaire, messagerie ou circuit de refus/retrait.
Les demandes non retenues restent Ouvert ; aucun statut supplémentaire n’est inventé.
La conservation et la volumétrie restent à qualifier avant production. Le
portefeuille externe est actuellement filtré/trié côté service sur les seules
études de l’organisme ; optimiser la pagination SQL si les volumes le justifient.

Le [batch 13 Super Client](BATCH_13.md) applique les huit fonctions validées de suivi externe transversal.
Les intégrations deviennent le batch 14 et le durcissement le batch 15.

## Application locale

Images backend/frontend reconstruites et application relancée ; PostgreSQL, API,
frontend, Keycloak et pgAdmin sont sains. La migration additive 0028 a été appliquée
sans réinitialiser les données existantes. Les données Client de démonstration
restent à préparer à la demande via le bouton ADMIN.

## Complément — dépôt et jeu de travail Client

Le dépôt Client exige le parc actif concerné, la priorité de l’étude et le code budgétaire. Ces valeurs sont conservées et préremplies pour l’orientation centrale ; le Client ne choisit pas le site.

En développement, préparer et rattacher explicitement toutes les études de travail :

```sh
docker compose exec -T backend /app/.venv/bin/python -m app.seed_clients --attach-existing
```

Commande réservée au mode de test, avec administrateur actif. Deux organismes fictifs
et trois profils applicatifs Client sont créés ; aucun mot de passe ou compte OIDC
n’est ajouté. Les études sont réparties entre les organismes, sans changement des
charges, pointages, affectations ni dates de planification. Les plans historiques
validés fournissent une échéance externe et un commentaire explicitement fictif.
Cette publication est propre aux fixtures ; le rattachement métier ordinaire ne
publie pas automatiquement une ancienne échéance. Chaque changement est audité.
Une seconde exécution ne duplique pas les rattachements ou publications.
Le mode de test ADMIN → Client affiche le portefeuille de DEMO_CLIENT ; les autres
clients d’un même organisme partagent leur portefeuille, sans accès à l’autre organisme.

### Recette du complément Client

- 3 tests d’intégration PostgreSQL Client : dépôt obligatoire, isolation,
  publication après validation et fixtures/mode ADMIN Client.
- 64 tests frontend réussis ; typage, lint et build frontend réussis.
- Typage backend (119 fichiers) et lint réussis.
- Chromium : dépôt avec parc/priorité/budget, orientation centrale avec budget
  conservé, retour au portefeuille Client réussis.
- Jeu local : 367 études rattachées et une demande de démonstration ajoutée,
  184 études par organisme ; 366 échéances historiques validées publiées pour
  la démonstration. Total planifié conservé : 78 578 h.
- Les profils fictifs sont accessibles via le mode de test ADMIN ; une connexion
  autonome de ces personnes nécessite leur provisionnement OIDC distinct.


## Correction du 26 septembre 2026 — validation et écrans Client

Le pilote central ouvre la fiche de la demande ou de l’étude, puis l’onglet
« Validation de l’étude ». Le bouton « Valider l’étude » affiche le site et la
nature (préremplis s’ils sont connus). La confirmation persiste l’orientation et
la validation ensemble, avec audit et contrôle serveur du rôle et du site actif.
Une section déjà affectée interdit de choisir un site différent à cette étape.
Le changement ultérieur de site conserve son circuit de transfert dédié.

L’espace Client reprend la présentation des pilotes : onglets portefeuille et
création, filtres multivalués dans les en-têtes, tri des références et échéances,
statuts cliquables, tableau avec parc/nature/priorité, fiche latérale responsive.
La création comporte trois rubriques : besoin ; parc/priorité/budget ;
interlocuteurs/échéance souhaitée. La fiche présente échéances, véhicule,
imputation, interlocuteurs, besoin et communications. Seule la projection
externe autorisée est chargée : aucune donnée interne de charge ou d’affectation.
Aucune migration ni modification du jeu de données n’est nécessaire.

Recette de la correction : 65 tests frontend réussis ; 6 tests PostgreSQL
(Client et migrations) réussis ; typage backend/frontend, lint et build réussis.
Le test Chromium couvre dépôt Client → fiche centrale → choix site/nature →
confirmation → retour au portefeuille Client. Les erreurs de qualification ne
laissent pas de site ni de validation partiellement enregistrés. Les fichiers
principaux sont ClientWorkspace, ClientIntakeWorkspace, CentralStudyValidation,
StudyWorkflow et studies/service.py + schemas.py, avec leurs tests associés.


## Présentation commune Client / pilote central

L’onglet « Demandes Client » est supprimé. Le portefeuille central rassemble aussi
les demandes sans site ; leur fiche donne accès à la validation centrale avec
choix du site et de la nature. L’ancienne URL redirige vers le portefeuille.

Les deux profils utilisent désormais les mêmes composants StudyList, StudyForm
et StudyOverview : grille, espacements, rubriques, filtres multivalués, tris
cumulés, pagination et fiche latérale identiques. Les champs/actions internes
sont exclus de la variante Client. Le Client charge uniquement les API externes,
y compris les options de dépôt ; aucune requête d’historique interne n’est émise.
Les pages API du portefeuille Client sont chargées avant filtration et tri afin
que ceux-ci s’appliquent à toutes les études de l’organisme (limite de volumétrie
à réévaluer avant production). L’échéance du Client reste l’échéance communiquée,
jamais une proposition de planification interne.

Recette de mutualisation : 66 tests frontend réussis, 5 tests d’intégration
Client/central réussis, typage/lint/build frontend réussis. Le parcours Chromium
vérifie le dépôt via le formulaire partagé, l’absence de l’onglet Demandes Client,
la présence de la demande sans site dans le portefeuille central, sa validation
et le retour au portefeuille Client. La navigation entre deux URL du même
portefeuille conserve désormais l’écran et la fiche ouverte.
