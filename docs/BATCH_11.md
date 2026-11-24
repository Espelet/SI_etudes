# Batch 11 — Exports et rationalisation du modèle

## Objectif 1 : portabilité des données

Depuis Pilotage ou Plan de charges, choisir le format puis **Exporter tout mon périmètre**
ou **Exporter avec les filtres**. Les routes GET /api/v1/exports/{etudes,utilisateurs,pointage,archive}
exigent exports.read (migration 0022 : ADMIN, PILOTE_LOCAL, PILOTE_CENTRAL).
Les RP, chefs de section et opérateurs n’obtiennent pas ce droit automatiquement.
L’admin testant un rôle utilise les permissions du rôle effectif.

- etudes.csv : une ligne par numéro d’étude, clé métier unique ; UUID interne conservé.
  Tous les attributs de l’étude, parc/priorité/statut, responsable et profil accessible,
  affectation, spécialités avec parts, reste à charge, total des pointages recalculé,
  détail de chaque pointage en JSON. Les données documentaires sont présentes seulement
  si le profil dispose de documents.read.
- utilisateurs.csv : identifiant, identité OIDC (sans jeton), nom, courriel, activation,
  profil, site, section, plafond journalier, spécialités, maquette mensuelle, capacités
  historiques et dernier contrôle hebdomadaire. Les utilisateurs inactifs sont inclus.
- pointage.csv : chaque saisie d’étude ou hors étude autorisée, heures, date, auteur,
  catégorie et numéro d’étude, sans fusion de saisies distinctes.
- export_DATE.zip : les trois fichiers précédents, sources/*.csv et manifest.json.
  Les tables sources conservent leurs identifiants, clés composites, données de référence
  et valeurs structurées ; le manifeste documente colonnes, types, nullabilité, PK/FK,
  filtres, comptes de lignes, conventions d’encodage et exclusions.

Le CSV est UTF-8 avec BOM, séparateur point-virgule, décimale point et dates ISO.
Les collections sont des tableaux JSON dans une cellule pour conserver une seule ligne
par étude ou utilisateur sans produit cartésien. Les guillemets, retours à la ligne et
accents sont échappés par csv.writer. Aucun mot de passe ni token n’est exporté.

Dans les sources, NULL est `\N`, le texte vide reste vide et un antislash initial d’un
texte est doublé. Les textes commençant (après espaces) par =, +, -, @ ou apostrophe
reçoivent une apostrophe initiale de protection contre l’interprétation tableur ; retirer
une seule apostrophe ajoutée pour retrouver la valeur source. Les valeurs numériques
négatives restent numériques. Les UUID permettent de reconstruire les relations ; les
acteurs historiques hors périmètre restent référencés sans divulgation de leur profil.

### Périmètre et filtre

Le pilote central exporte tous les sites, **sans les données documentaires**, conformément
à la décision utilisateur. ADMIN garde la même exclusion tant qu’il n’a pas documents.read.
Le pilote local exporte les études de son site, leurs pointages historiques (y compris
ceux d’un ancien RP), les personnes actuellement rattachées et leurs activités hors étude.
Un profil personnel d’un autre site n’est pas ajouté parce qu’il a pointé historiquement.
Les référentiels transverses sont inclus ; les sites/sections restent périmétrés.

L’export complet n’est pas limité à l’horizon du plan : études terminées et historiques
sont inclus. L’export filtré réutilise StudyFilters (parc, nature, spécialité, site,
section, RP, dates, charges, texte, etc.). Un identifiant local hors périmètre est refusé.
Une période de consultation sélectionne les études qui la recoupent ou ont une activité
sur cette période, puis exporte tout leur historique de pointage. Les filtres métier
sélectionnent les personnes liées aux études retenues et excluent les activités hors
étude ; sans filtre métier, les personnes sans étude et leurs activités sont conservées.
Les exports ne modifient aucune étude ni affectation. Une trace exported conserve le
périmètre, les filtres et les comptes, sans recopier tout le contenu exporté.

Le journal technique audit_logs n’est pas inclus : il traverse les domaines et peut
contenir documents et données personnelles hors périmètre. Les traces restent consultables
via les droits d’audit existants. Les fichiers DOCX/PDF sont des représentations, pas des
sources exportées ici. Les bases Keycloak, pgAdmin et les secrets techniques sont exclus.
L’archive ne remplace donc pas une sauvegarde PostgreSQL complète à usage administrateur.

## Objectif 2 : audit et rationalisation

Rapport : [audit de rationalisation](backend/audit/RATIONALISATION.md).
Inventaire objet par objet : [schéma déclaré](backend/audit/schema-declare.json).
Le rapport retrace tous les batches et migrations, distingue duplications intentionnelles,
objets historiques et incohérences, examine contraintes/index/types/audit, identifie les
limites de preuve et propose une trajectoire progressive.

La rationalisation appliquée (0023) supprime le doublon studies.skill_distribution :
les pourcentages rejoignent study_required_skills, avec les FK existantes, une contrainte
de borne et un trigger différé garantissant deux spécialités totalisant 100 % si ventilées.
Les études non ventilées gardent leurs liens avec des pourcentages NULL. Le format API
skill_distribution reste inchangé, reconstruit depuis les liens ; les consommateurs
planning et écrans continuent de fonctionner. La migration refuse les données incohérentes
avant toute conversion. Le downgrade reconstruit le JSON. Les instantanés documentaires,
l’audit et les anciennes capacités ne sont pas fusionnés car ils ont d’autres temporalités.

Inventaire réel en lecture seule, via réseau Docker :

```sh
make audit-db > /tmp/audit-instance.json
```

Le script est destiné à l’administrateur technique. Il ne publie pas le port PostgreSQL.
Le rapport déclaré ne prouve pas l’absence d’objets ajoutés directement dans une instance.
L’usage réel, les volumétries et la pertinence définitive des index restent à confirmer
avec cette collecte et des plans EXPLAIN avant toute suppression.

## Mise en service, recette et limites

Sauvegarder la base, arrêter les écritures puis démarrer backend/frontend compatibles
avec 0022/0023 (`make up-dev-admin` en développement). La suppression du JSON exige un
déploiement coordonné : ancien backend et nouveau schéma ne sont pas compatibles.

1. Exporter chaque CSV et le ZIP en central : présence des études terminées/inactifs,
   absence totale des fichiers/champs documentaires et présence des tables sources.
2. En local, comparer les numéros d’études avec le site ; tester un UUID extérieur (403),
   filtre nature/parc, période et export complet sans filtre.
3. Ouvrir les CSV avec accents/points-virgules/sauts de ligne ; vérifier unicité du numéro,
   JSON des collections, rapprochement des pointages et distinction NULL/texte vide.
4. Vérifier que RP et chef ne peuvent pas appeler les routes, même directement.
5. Vérifier la ventilation 80/20 avant/après migration et modification locale ; tenter
   un état SQL final partiel (refus à la fin de transaction), puis tester le downgrade
   sur une base de recette et vérifier la reconstruction du JSON.
6. Collecter l’audit réel et confronter les objets et statistiques avec le rapport déclaré.

Les exports sont construits en mémoire, sans tâche asynchrone. Le verrou commun des
écritures applicatives garantit une extraction cohérente entre tables au prix d’une
attente des mutations pendant l’export. Une volumétrie importante devra être mesurée
avant production et pourra justifier streaming/snapshot transactionnel dédié. Les
écritures SQL directes hors mécanisme applicatif ne bénéficient pas de ce verrou.

Fichiers : domaine exports (router/service/repository/formatting), migration 0022,
normalisation études et migration 0023 ; ExportActions et ReportWorkspace ; audit_schema,
script/Makefile et documentation d’audit ; tests exports, droits, formats, UI, E2E et
intégrité. Aucun batch 12 ni dépendance applicative ajouté.

### Vérifications réalisées

- Backend : 34 tests hors intégration réussis ; Ruff, formatage et mypy réussis.
  Les modules de tests santé et workflow documentaire sont exclus de cette exécution
  car la bibliothèque système libgobject requise par WeasyPrint manque ici.
- Frontend : tests unitaires, ESLint, typage TypeScript et Prettier réussis.
- Alembic : génération SQL hors ligne de la montée jusqu’à 0023 et de la descente
  0023 → 0021 réussie ; cela ne valide pas l’exécution des triggers sur PostgreSQL.
- Les sept scénarios E2E sont collectés. Leur exécution, les tests d’intégration,
  l’application et le retour arrière réels des migrations ainsi que l’audit du catalogue
  restent à effectuer avec Docker : son socket n’est pas accessible dans cet environnement.
