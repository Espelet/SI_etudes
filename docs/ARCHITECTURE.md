# Architecture

## Correction 0027 — propositions et validations d’étude

Le cycle RP → chef de section → pilote local, les indices de replanification,
les blocages proposés par le RP et le transfert central avec reprise du circuit
remplacent les transitions immédiates décrites historiquement ci-dessous.
Voir [ADR 0007](adr/0007-study-review-workflow.md) pour les règles et la recette.


## Batch 00
Monolithe modulaire dans un monorepo. React, TypeScript strict, Vite, Material UI,
TanStack Query et React Router côté navigateur. FastAPI, Pydantic, SQLAlchemy 2,
Psycopg 3 et Alembic côté serveur. PostgreSQL est la source de vérité.

Le module technique health respecte router → service → repository → database.
Le repository exécute SELECT 1 ; le service interprète la disponibilité ; le router
traduit le résultat en HTTP 200 ou 503. Aucune information de connexion n'est exposée.
Les connexions ont un délai borné ; le moteur est libéré à l'arrêt de l'application.
SQLAlchemy synchrone et endpoints synchrones exécutés par FastAPI dans son pool
évitent de bloquer la boucle asynchrone sans multiplier les abstractions.

En développement, Compose démarre PostgreSQL, backend et frontend.
Vite transmet /api au backend : le navigateur utilise la même origine.
VITE_API_BASE_URL est une valeur publique fixée au démarrage/build, jamais un secret.
Le serveur Vite est destiné au développement, pas à un déploiement de production.
La configuration backend est centralisée dans core/config.py.

## Cible future, non implémentée
OIDC/OAuth2 avec fournisseur externe compatible Keycloak ; RBAC centralisé au
Batch 01. Aucun compte, jeton factice ni moteur de permissions au Batch 00.
Documents générés depuis les données structurées ; aucune source métier DOCX/PDF.
Voir ADR 0001 pour les décisions du socle.

## Batch 07 — Documents

Le domaine documents conserve router → service → repository. Les services
contrôlent le workflow et construisent les instantanés ; les repositories
accèdent aux versions et aux décisions PostgreSQL. Les rendus DOCX (docxtpl et
python-docx) et PDF (WeasyPrint) partagent une présentation construite à partir
des données versionnées et des modèles de `backend/template`. Les fichiers sont
renvoyés en mémoire, sans ressaisie depuis un document bureautique. Les ressources
externes sont interdites au moteur PDF et les textes sont échappés dans les modèles.

## Batch 09

CentralService compose les projections existantes de planning et capacité pour
produire les consolidations multisites, sans persistance de doublons. Le RBAC
sépare ADMIN et PILOTE_CENTRAL. La simulation en développement reste réservée à
l’identité réelle ADMIN et respecte les droits du profil effectif.

## Batch 10

La simulation d’accueil par site utilise SiteAssignmentService et les projections
existantes. capacity_analysis partage les budgets journaliers par spécialité et les
diagnostics mensuels avec le plan central. Aucun stockage ou application de scénario.

Complément batch 10 : CentralService agrège les projections existantes par site et
axe d’analyse. Le calcul distingue une charge associée à plusieurs compétences d’une
charge ventilée. La nature métier est validée par StudyNature et une contrainte SQL ;
sa classification passe par StudyService et l’audit sous le verrou d’écriture commun.

La ventilation d’étude est une écriture dédiée de StudyService sous verrou commun,
avec contrôle de permission et périmètre, mise à jour atomique des spécialités requises
et audit. skill_fraction partage le calcul du reste par spécialité entre projections.
La projection consultative respecte les pourcentages de ventilation des études.

Précision des plans : budgets calculés à partir des jours ouvrés, mais exposition et
diagnostic mensuels uniquement. Le dépassement compare les totaux du mois, sans
cumuler les excédents journaliers. La simulation par site utilise la même règle.

## Batch 11

ExportService contrôle exports.read et le périmètre, compose les CSV métier et les
sources ; ExportRepository porte les requêtes SQLAlchemy. Un verrou applicatif garantit
la cohérence de l’extraction, qui reste en mémoire et doit être dimensionnée avant usage
massif. La ventilation est normalisée dans la liaison étude/spécialité ; les réponses API
restent compatibles. L’audit technique des catalogues est une commande en lecture seule,
indépendante des endpoints métier et du périmètre des exports utilisateurs.

## Batch 12 — portail Client

Le domaine clients respecte router → service → repository. L’authentification
OIDC est commune, les réponses externes sont dédiées et ne sérialisent pas les
champs internes. Le serveur détermine l’organisme depuis le profil et vérifie son
activation à chaque accès. Les écritures utilisent le verrou commun des mutations.
Le circuit d’étude est réutilisé ; la validation finale du plan publie l’échéance
et le commentaire externe dans la même transaction. Voir [ADR 0008](adr/0008-client-portal.md).

## Composants de consultation configurables

Les portefeuilles utilisent une configuration commune par profil et des menus
partagés pour les filtres. La période affichée d’un plan est indépendante des
critères d’étude envoyés au backend. Voir [FRONT_FILTRES.md](front/FRONT_FILTRES.md).

## Batch 13 — lecture externe transverse

TransverseService utilise ClientRepository et la projection explicite ClientStudy.
Il filtre les statuts actifs et enrichit seulement avec l’organisme et les alertes
externes. TransverseStudy ne sérialise aucun attribut ORM interne. Les routes CSV
et revue valident les identifiants sur le périmètre recalculé. L’interface réutilise
StudyList et ClientStudyDetails, avec configuration superClient ; filtres, sélection
et export restent distincts. Aucun calcul de MACAP ni flux d’écriture métier.

## Présentation commune DSFR

Le socle visuel utilise `@gouvfr/dsfr` 1.15.3. `SiteFrame` encadre les routes
avec les éléments DSFR et un contenu principal unique. `WorkspaceNavigation`
centralise les navigations des profils. Les widgets métier MUI conservent leurs
interactions et partagent le thème `app/theme.ts`, aux couleurs et à la typographie
DSFR. React contrôle les interactions ; aucun script DSFR ne modifie son DOM.
Polices, logo et favicon sont empaquetés par Vite et servis localement.
Voir [ADR 0011](adr/0011-dsfr.md) et [DESIGN_SYSTEM.md](front/DESIGN_SYSTEM.md).

La correction DSFR n°1 ajoute `design-system/components` pour les widgets communs
avec structures HTML DSFR et état contrôlé par React. `StudyForm`, `StudyList`,
`DataTable` et les filtres temporels les réutilisent selon leur configuration
métier ; les permissions restent indépendantes. MUI fournit encore le mécanisme
de focus/portail des modales, pas leur présentation. Voir les
[contrats et variantes](front/DSFR_COMPOSANTS.md).
