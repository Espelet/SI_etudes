# ROADMAP – SI ÉTUDES

## Correction 0027 — propositions et validations d’étude

Le cycle RP → chef de section → pilote local, les indices de replanification,
les blocages proposés par le RP et le transfert central avec reprise du circuit
remplacent les transitions immédiates décrites historiquement ci-dessous.
Voir [ADR 0007](adr/0007-study-review-workflow.md) pour les règles et la recette.


Cycle de vie unifié : Ouvert, À planifier, En cours, À replanifier, Bloquée avec
motif local, Terminée par décision locale. Reprise des études planifiées comme
validées ; migration 0026 et règles : [ADR 0006](adr/0006-study-lifecycle.md).

Correction du parcours de création : référence mensuelle automatique, besoin créé
par le central au niveau site, affectation locale puis estimation et fin planifiée
par le RP affecté. Formulaire réorganisé et actions dédiées dans les fiches.
Migration 0025 et recette : [ADR 0005](adr/0005-study-intake.md).

## 1. Objet du document

Cette roadmap organise le développement incrémental du **SI Études**, plateforme web destinée à remplacer progressivement les fonctions actuellement assurées par la base Access, à compléter ou remplacer le périmètre de gestion des études de GAEL, et à fournir un outil de pilotage métier adapté à la maîtrise d’œuvre.

Le développement est organisé par **batches fonctionnels successifs**. Chaque batch constitue un périmètre fermé, devant être développé, testé et validé avant d’engager le suivant.

Le principe directeur est le suivant :

> **Le Client exprime le besoin ; le responsable de projet produit la donnée opérationnelle ; le niveau local pilote la production ; le niveau central pilote le processus ; ADMIN administre l’outil.**

Une donnée ne doit être saisie qu’une seule fois. Les niveaux supérieurs exploitent et agrègent les données déjà produites au niveau opérationnel.

Le **parc de véhicules ou de matériels** constitue une donnée structurante du SI. Il intervient dans le suivi, la priorisation, l’affectation, le plan de charges, les indicateurs et l’aide à la décision.

---

# 2. Cible technique

## 2.1. Frontend

- React ;
- TypeScript en mode strict ;
- Vite ;
- Material UI ;
- TanStack Query ;
- TanStack Table ;
- React Hook Form ;
- Zod ;
- Apache ECharts.

## 2.2. Backend

- Python ;
- FastAPI ;
- SQLAlchemy 2 ;
- Pydantic ;
- Alembic.

Architecture imposée :

```text
router
  -> service
      -> repository
          -> database
```

La logique métier appartient aux services.  
Les repositories assurent uniquement la persistance et la lecture des données.

## 2.3. Base de données

- PostgreSQL.

La base PostgreSQL constitue la **source de vérité métier**.

Les documents DOCX et PDF sont des représentations de données structurées et ne doivent jamais devenir la source de vérité fonctionnelle.

## 2.4. Authentification et autorisation

- Authentification via OpenID Connect / OAuth2 ;
- cible possible : Keycloak ;
- gestion des droits par RBAC ;
- contrôle des permissions systématiquement côté backend.

Profils fonctionnels minimum :

- `RESPONSABLE_PROJET` ;
- `OPERATEUR_ATELIER` ;
- `CHEF_SECTION` (RP et pilotage limité à sa section) ;
- `PILOTE_LOCAL` ;
- `PILOTE_CENTRAL` ;
- `ADMIN` (administration distincte du pilotage central) ;
- `CLIENT` (batch 12).

Le rôle Client est limité à son organisme, sans héritage des permissions de pilote.

## 2.5. Documents

- génération DOCX : `docxtpl` ;
- manipulation DOCX : `python-docx` ;
- génération PDF : WeasyPrint ou conversion LibreOffice headless selon le cas ;
- stockage documentaire abstrait du métier ;
- stockage local en développement, stockage compatible avec l’infrastructure cible en production.

## 2.6. Tests et qualité

Backend :

- pytest ;
- pytest-asyncio ;
- httpx ;
- Ruff ;
- mypy.

Frontend :

- Vitest ;
- React Testing Library ;
- ESLint ;
- Prettier ;
- TypeScript strict.

End-to-end :

- Playwright.

## 2.7. Infrastructure et versioning

- Git ;
- dépôt monorepo ;
- Docker ;
- Docker Compose ;
- GitLab CI si disponible dans l’environnement cible.

---

# 3. Principes permanents de développement

Les règles suivantes s’appliquent à tous les batches.

## 3.1. Périmètre

- travailler exclusivement sur le batch demandé ;
- ne pas anticiper les batches suivants ;
- ne pas effectuer de refactoring massif hors périmètre ;
- ne pas introduire de nouvelle dépendance sans justification ;
- ne pas créer d’architecture microservices.

Pour les évolutions d'interface, documenter le besoin, le parcours, les
wireframes, les règles de composants, la maquette, la recette et le lien vers
l'implémentation selon la [méthode frontend](front/METHODE.md). Le
[dossier pilote central](front/pilote-central/README.md) est la première base
reconstituée à partir du POC ; sa validation métier reste à conduire.

## 3.2. Données

- une donnée ne doit pas être saisie plusieurs fois ;
- PostgreSQL constitue la source de vérité ;
- les documents sont générés à partir des données structurées ;
- les suppressions doivent être évitées lorsqu’un archivage ou une désactivation permet de préserver la traçabilité ;
- toute donnée structurante doit rester exportable.

## 3.3. Sécurité

- les permissions sont contrôlées côté backend ;
- le frontend n’est jamais considéré comme une autorité de sécurité ;
- les droits sont centralisés dans un système RBAC ;
- les secrets ne sont jamais versionnés ;
- aucune donnée opérationnelle réelle ne doit être utilisée dans les fixtures et jeux de tests de développement.

## 3.4. Traçabilité

Les actions structurantes doivent être historisées, notamment :

- changement de profil utilisateur ;
- changement de rattachement d’un utilisateur ;
- changement de priorité d’un parc ;
- changement de responsable d’étude ;
- changement de statut d’une étude ;
- validation documentaire ;
- saisie ou modification d’un contrôle atelier.

## 3.5. Méthode de travail avec Cursor

Avant chaque batch, Cursor doit :

1. lire `AGENTS.md` ;
2. lire `docs/CDCF.md` ;
3. lire `docs/ARCHITECTURE.md` ;
4. lire `docs/DATA_MODEL.md` ;
5. lire `docs/PERMISSIONS.md` ;
6. lire les ADR concernés ;
7. analyser le code existant ;
8. reformuler le périmètre du batch ;
9. identifier les modèles concernés ;
10. identifier les endpoints nécessaires ;
11. identifier les composants frontend nécessaires ;
12. identifier les permissions concernées ;
13. identifier les migrations Alembic nécessaires ;
14. proposer les tests ;
15. présenter le plan d’implémentation.

Cursor ne doit pas commencer à coder avant d’avoir présenté ce plan.

À la fin de chaque batch :

- exécuter les tests backend ;
- exécuter les tests frontend ;
- exécuter les linters ;
- vérifier le typage ;
- vérifier les migrations ;
- lister les fichiers modifiés ;
- indiquer les critères de recette satisfaits ;
- documenter les éventuelles limites ;
- ne pas commencer le batch suivant.

---

# 4. Vue d’ensemble de la roadmap

| Batch | Objet principal | Résultat attendu |
|---|---|---|
| **00** | Socle technique | Application vide mais fonctionnelle |
| **01** | Utilisateurs, profils, référentiels | Administration fonctionnelle et RBAC |
| **02** | Gestion des études | Création et affectation d’une étude |
| **03** | Pointage et dashboard RP | Production de la donnée opérationnelle |
| **04** | Pilotage local et plan de charges | Vision charge/capacité au niveau local |
| **05** | Aide à l’affectation | Pré-attribution assistée des études |
| **06** | Gestion documentaire | Réservation et gestion des documents |
| **07** | Génération et validation documentaire | Production standardisée et workflow |
| **08** | Dossier numérique atelier | Exploitation du DRC par l’opérateur |
| **09** | Pilotage central | Vision consolidée multi-sites |
| **10** | Simulation / aide à la décision centrale | Arbitrage capacitaire et priorisation |
| **11** | Export CSV complet | Réversibilité et maîtrise des données |
| **12** | Profil Client | Dépôt d’études et suivi externe du portefeuille de son organisme |
| **13** | Super Client | Vision externe transversale des études actives |
| **14** | Intégrations externes | Connexion à l’écosystème SI |
| **15** | Durcissement et recette | Préparation au déploiement et à l’homologation |

---

# 5. BATCH 00 – Socle technique

## Branche

```bash
git checkout -b feat/00-foundation
```

## Objectif

Obtenir une application vide mais opérationnelle, constituant le socle commun de tous les développements futurs.

## Périmètre

### Backend

- FastAPI ;
- SQLAlchemy ;
- Alembic ;
- PostgreSQL ;
- pytest ;
- Ruff ;
- mypy ;
- endpoint de santé.

### Frontend

- React ;
- TypeScript ;
- Vite ;
- Material UI ;
- TanStack Query ;
- Vitest ;
- page de démarrage ;
- gestion de la configuration d’environnement.

### Infrastructure

- Docker Compose ;
- PostgreSQL ;
- frontend ;
- backend ;
- variables d’environnement ;
- structure du dépôt ;
- CI minimale.

## Livrables

- `docker-compose.yml` ;
- backend démarrable ;
- frontend démarrable ;
- première migration Alembic ;
- `/api/v1/health` ;
- tests de santé ;
- configuration lint/type.

## Critères de sortie

- PostgreSQL démarre ;
- backend démarre ;
- frontend démarre ;
- `GET /api/v1/health` renvoie `200` ;
- tests et linters passent ;
- aucune fonctionnalité métier n’est implémentée.

## Dépendance

Aucune.

---

# 6. BATCH 01 – Utilisateurs, profils et référentiels

## Branche

```bash
git checkout -b feat/01-users-rbac-references
```

## Objectif

Mettre en place le socle d’administration fonctionnelle du SI.

## Modèles principaux

- User ;
- Site ;
- Section ;
- Role ;
- Permission ;
- UserProfile ;
- Skill ;
- VehiclePark ;
- AuditLog.

## Fonctions

Le pilote central doit pouvoir :

- créer un utilisateur ;
- activer ou désactiver un utilisateur ;
- attribuer un profil ;
- modifier un profil ;
- rattacher un utilisateur à un site ;
- rattacher un utilisateur à une section ;
- gérer ses compétences ;
- créer ou modifier un parc ;
- définir ou modifier le niveau de priorité d’un parc.

## Règles métier

- les niveaux de priorité des parcs sont définis par une énumération Python versionnée ;
- toute modification de profil ou de priorité de parc est historisée ;
- les permissions sont centralisées.

## Critères de sortie

Le pilote central peut :

- créer un utilisateur ;
- lui attribuer `RESPONSABLE_PROJET` ;
- le rattacher à un site et une section ;
- lui attribuer des compétences ;
- créer un parc ;
- modifier la priorité de ce parc ;
- consulter l’historique des modifications.

## Dépendance

Batch 00.

---

# 7. BATCH 02 – Gestion des études

## Branche

```bash
git checkout -b feat/02-studies
```

## Objectif

Permettre la création, la consultation, la modification et l’affectation des études.

## Modèles principaux

- Study ;
- StudyStatus ;
- StudyPriority ;
- StudyRequiredSkill ;
- StudyAssignment.

## Données minimales d’une étude

- identifiant ;
- référence ;
- intitulé ;
- description du besoin ;
- parc concerné ;
- client ;
- bénéficiaire ;
- correspondant technique ;
- prescripteur ;
- nature de l’étude (classement unique, obligatoire à la création) ;
- imputation budgétaire ;
- priorité P0/P1/P2 ;
- Heures planifiées ;
- heures consommées ;
- reste à charge ;
- date de début ;
- date de fin souhaitée ;
- date de fin planifiée ;
- statut ;
- site ;
- section ;
- responsable de projet ;
- spécialités nécessaires.

## Règles métier

- le parc est une donnée obligatoire ;
- toutes les données définissantes d'une études peuvent être utilisées comme dimension de filtrage et de pilotage ;
- tous les champs sauf les heures planifiées et la date de fin planifiée sont obligatoires à la création d'une étude ;
- les chefs de section, chefs de BE, pilotes locaux et pilotes centraux ont la possibilité de modifier les données d'une étude ;
- un devis validé  par le chef de section du le chef du BE permet au responsable de projet d'ajouter la date de fin planifiée et les heures de travail planifiées ;
- l’affectation est historisée.

## Profils concernés

- chef de section ;
- chef de BE ;
- pilote local ;
- responsable de projet en consultation de son portefeuille.

## Critères de sortie

- création d’une étude ;
- rattachement à un parc ;
- affectation à un responsable ;
- consultation de la fiche ;
- consultation du portefeuille par le responsable de projet ;
- permissions respectées.

## Dépendance

Batch 01.

---

# 8. BATCH 03 – Pointage et tableau de bord du responsable de projet

## Branche

```bash
git checkout -b feat/03-time-tracking-dashboard
```

## Objectif

Mettre la donnée opérationnelle à la source, au niveau du responsable de projet.

## Modèles principaux

- TimeEntry ;
- ActivityCategory.

## Catégories initiales

- étude ;
- assistance technique ;
- gestion ;
- autre ;
- absence.

Les catégories hors étude doivent être administrables.

## Fonctions

Le responsable de projet peut :

- pointer quotidiennement du temps sur une étude ;
- pointer du temps sur une catégorie hors étude ;
- consulter son historique de pointage ;
- modifier un pointage selon les droits définis ;
- consulter son portefeuille d’études.

## Dashboard responsable de projet

Afficher notamment :

- étude ;
- parc ;
- priorité ;
- heures prévues ;
- heures consommées ;
- reste à charge ;
- date de fin souhaitée ;
- date de fin planifiée ;
- statut ;
- niveau d’avancement ;
- alertes de replanification.

## Règles métier

Le reste à charge est calculé à partir de :

```text
charge prévue - charge consommée
```

Une étude est signalée comme nécessitant une replanification notamment si :

- les heures consommées dépassent les heures prévues ;
- la date de fin planifiée est dépassée alors que l’étude n’est pas terminée.

## Critères de sortie

Un responsable de projet peut :

- pointer du temps ;
- voir le temps consommé augmenter ;
- voir le reste à charge diminuer ;
- visualiser l’information actualisée dans son dashboard.

## Dépendance

Batch 02.

---

# 9. BATCH 04 – Pilotage local et plan de charges

Évolution : les pilotes locaux et centraux disposent de « Créer une étude ».
Le formulaire couvre tous les champs du modèle d’étude : référence, intitulé,
description, client, bénéficiaire, contact technique, prescripteur, budget, parc,
priorité d’étude, compétences, charge estimée, dates de début/souhaitée/planifiée,
statut, site, section, responsable et nature de l’étude. La priorité du parc reste
une donnée du référentiel, affichée sans double saisie. Les champs calculés
(consommé et reste) proviennent des pointages. Le pilote local crée dans son site.

## Branche

```bash
git checkout -b feat/04-local-planning
```

## Objectif

Donner aux chefs de section, chefs de BE et pilotes locaux les moyens de piloter la charge et la capacité.

## Contrôle hebdomadaire des pointages

Le pilote local contrôle chaque semaine les pointages des responsables de projet
rattachés à son site, sur la semaine précédente (lundi au dimanche). L’écran
présente le détail des études et activités hors étude, les totaux par jour et
par semaine, ainsi que les états À contrôler / Contrôlée / À recontrôler.
La confirmation est explicite, historisée et réservée aux semaines terminées.
Une correction du RP invalide le contrôle précédent sans bloquer le pointage.
Le pilote central dispose du même contrôle sur tous les sites.

Les filtres du pilotage et du plan de charges présentent uniquement le site,
les sections et les RP du périmètre autorisé. Les autres paramètres et les tris
restent disponibles ; un identifiant hors périmètre est refusé côté serveur.

## Modèles principaux

- WeeklyReview ;
- Capacity ;
- PlanningPeriod.

## Fonctions

Visualiser la charge :

- par responsable de projet ;
- par sites ;
- par période ;
- par spécialité ;
- par parc de véhicules ;
- par priorité ;
- par type d’étude.

Comparer :

- capacité disponible ;
- charge planifiée ;
- reste à charge ;
- nouvelles études à intégrer.

## Indicateurs locaux

- études en cours ;
- études terminées ;
- études en retard ;
- études à replanifier ;
- études bloquées ;
- charge consommée ;
- reste à charge ;
- taux de charge ;
- échéances à venir ;
- charge par parc ;
- avancement par parc.

## Critères de sortie

Le pilote local peut :

- visualiser la charge d’une section ;
- identifier une surcharge ;
- filtrer par parc ;
- identifier les responsables disponibles ;
- suivre les études à replanifier.

## Dépendance

Batch 03.

---

# 10. BATCH 05 – Aide à l’affectation

Évolution : l’assistant part de paramètres saisis, sans étude préexistante.
La priorité du parc est préremplie et peut être modifiée pour la simulation
uniquement. Le site définit le périmètre et la date de début complète les sept
paramètres ci-dessous. La simulation ne persiste rien. Choisir un candidat
préremplit le formulaire de création du batch 04 ; la création et l’affectation
sont confirmées seulement après complément et validation des informations.

## Branche

```bash
git checkout -b feat/05-assignment-assistant
```

## Objectif

Proposer une pré-attribution d’étude à partir de critères objectifs.

## Entrées principales

Pour l’étude :

- parc ;
- priorité de l’étude ;
- priorité du parc ;
- compétences nécessaires ;
- charge estimée ;
- date souhaitée ;
- date planifiée.

Pour le responsable de projet :

- compétences ;
- charge actuelle ;
- charge future ;
- disponibilité.

## Sortie attendue

Une liste ordonnée de responsables potentiels, avec justification des critères.

## Principe métier

> **Le SI recommande ; l’humain décide.**

L’outil ne doit pas affecter irréversiblement une étude sans validation humaine.

## Critères de sortie

- proposition de plusieurs responsables ;
- score ou classement explicable ;
- prise en compte du parc et de sa priorité ;
- prise en compte des compétences et de la charge ;
- décision finale laissée au pilote local.

## Dépendance

Batch 04.

---

# 11. BATCH 06 – Gestion documentaire

## Branche

```bash
git checkout -b feat/06-document-management
```

## Objectif

Mettre en place la gestion structurée des documents d’étude.

## Modèles principaux

- StudyDocument ;
- DocumentType ;
- DocumentNumber ;
- DocumentVersion.

## Fonctions

Réserver un identifiant documentaire unique pour chaque :

- plans de définition ;
- gammes opératoires ;
- plans de contrôle ;
- dossiers de réparation et de contrôle ;
- documents RAC ;
- autres types documentaires paramétrables.

## Règles métier

- identifiant unique par site (SIREN) ;
- identifiant de la forme SIREN + xxxx + xx (année) ;
- rattachement à une étude ;
- rattachement à un type ;
- rattachement à une version ;
- traçabilité de l’attribution.

## Critères de sortie

- réservation d’un numéro ;
- unicité garantie ;
- consultation des documents d’une étude ;
- gestion des versions.

## Dépendance

Batch 02.

---

# 12. BATCH 07 – Génération et validation documentaire

Implémentation : voir [BATCH_07.md](BATCH_07.md). Migration 0015, exports PDF/DOCX,
contenu technique versionné et validation chef de section puis pilote local.
Recette PostgreSQL et E2E à exécuter dans Docker avant clôture du batch.

## Branche

```bash
git checkout -b feat/07-document-generation-workflow
```

## Objectif

Générer automatiquement les documents normalisés à partir des données structurées et mettre en place le circuit de validation. Un dossier "template" avec le format de chaque document sera créé.

## Documents concernés

- gamme opératoire ;
- plan de contrôle ;
- liste d’outillages ;
- DRC ;
- documents RAC ;
- autres documents normalisés.

## Workflow minimal

```text
BROUILLON
  -> SOUMIS_VALIDATION
      -> VALIDÉ
          -> DIFFUSÉ
```

ou :

```text
SOUMIS_VALIDATION
  -> REFUSÉ
```

## Acteurs possibles

- responsable de projet ;
- chef de section ;
- pilote local ;
- autre valideur défini par le processus.

## Traçabilité

Conserver :

- auteur ;
- version ;
- valideur ;
- date ;
- décision ;
- commentaire.

## Critères de sortie

- génération d’un PDF depuis les données ;
- soumission à validation  : d'abord chef de section, puis pilote local ;
- validation ou refus ;
- historisation de la décision.

## Dépendance

Batch 06.

---

# 13. BATCH 08 – Dossier numérique atelier

**Sauté sur demande utilisateur : non implémenté.**

## Branche

```bash
git checkout -b feat/08-workshop
```

## Objectif

Permettre à l’opérateur atelier d’exploiter directement le dossier de réparation et de contrôle dans le SI.

## Modèles principaux

- RepairControlFile ;
- Operation ;
- OperationControl ;
- OperationControlResult.

## Onglet atelier

L’opérateur doit pouvoir consulter :

- ordre des opérations ;
- description ;
- consignes ;
- outillages ;
- plans ;
- caractéristiques ;
- éléments de contrôle.

## Saisie atelier

L’opérateur peut renseigner :

- cote mesurée ;
- valeur mesurée ;
- conforme / non conforme ;
- commentaire ;
- autre information de contrôle définie dans la gamme.

## Règles métier

Lorsque des valeurs nominales et tolérances sont définies, le SI doit pouvoir :

- comparer la valeur saisie ;
- signaler les écarts ;
- conserver la valeur brute saisie.

Chaque résultat doit être lié :

- à l’étude ;
- au DRC ;
- à l’opération ;
- à l’opérateur ;
- à la date et à l’heure.

## États d’une opération

```text
À RÉALISER
  -> EN COURS
      -> RÉALISÉE
          -> CONTRÔLÉE
```

## Critères de sortie

Un opérateur peut :

- ouvrir un DRC ;
- consulter les opérations ;
- renseigner un contrôle ;
- valider une opération ;
- retrouver l’historique de ses saisies.

## Dépendance

Batch 07.

---

# 14. BATCH 09 – Pilotage central

Implémentation et séparation ADMIN/PILOTE_CENTRAL : voir [BATCH_09.md](BATCH_09.md).
Migration 0016 ; recette PostgreSQL/E2E encore à exécuter.

## Branche

```bash
git checkout -b feat/09-central-steering
```

## Objectif

Donner au pilote central une vision consolidée du processus Études sur l’ensemble des sites.

## Filtres principaux

- site ;
- section ;
- responsable ;
- parc ;
- spécialité ;
- client ;
- bénéficiaire ;
- priorité ;
- statut ;
- RAC ;
- innovation ;
- période.

## Indicateurs principaux

- nombre d’études ;
- études en cours ;
- études terminées ;
- études en retard ;
- études à replanifier ;
- charge consommée ;
- reste à charge ;
- capacité ;
- charge par parc ;
- charge par site ;
- charge par spécialité ;
- respect des délais ;
- gains économiques lorsque la donnée existe.

## Parc comme axe de pilotage

Le pilote central doit pouvoir :

- visualiser le portefeuille par parc ;
- mesurer la charge par parc ;
- identifier les retards par parc ;
- comparer capacité et besoin ;
- exploiter la priorité paramétrée des parcs.

## Critères de sortie

Le pilote central peut :

- visualiser l’ensemble des sites ;
- filtrer par parc ;
- suivre les retards ;
- suivre la charge ;
- visualiser les tensions capacitaires.

## Dépendance

Batch 04.

---

# 15. BATCH 10 – Simulation consultative par site

Périmètre corrigé par décision utilisateur : suppression des scénarios centraux
persistés et de leur application. Simulation d’un besoin saisi par le pilote central
pour comparer les capacités des sites par spécialité. Aucune création, affectation,
application ou action de transfert depuis ce parcours.

Plan de charges : dépassements mensuels par site et spécialité,
avec références des études contributrices pour préparer les discussions de transfert.
Les natures et ventilations d’études des migrations 0019/0020 sont conservées.
Migration 0021 : retrait de la table de scénarios et de simulation.central.
Détail et recette : [BATCH_10.md](BATCH_10.md).

---

# 16. BATCH 11 – Export CSV complet

Implémentation des deux objectifs : [BATCH_11.md](BATCH_11.md), exports et
[audit de rationalisation](backend/audit/RATIONALISATION.md). Migrations 0022/0023.
Recette PostgreSQL/E2E et collecte réelle du catalogue à confirmer.

## Branche

```bash
git checkout -b feat/11-csv-export
```

## Objectif

Garantir la maîtrise, la portabilité et la réversibilité des données.

## Objectif secondaire

Rationnaliser et regrouper autant que faire se peut les BDD produites lors de la construction du SI.
Objectifs

L’audit doit permettre de :

reconstituer l’évolution du modèle de données batch par batch ;
établir l’inventaire exhaustif des objets existants ;
repérer les objets redondants, obsolètes, inutilisés ou contradictoires ;
identifier les tables ou colonnes représentant un même concept métier sous des noms différents ;
repérer les structures identiques dupliquées dans plusieurs schémas ou bases ;
détecter les différences injustifiées de types, formats, unités, granularités ou règles de gestion ;
vérifier les clés primaires, clés étrangères, contraintes d’unicité et règles d’intégrité ;
repérer les relations implicites qui devraient être matérialisées ;
identifier les données de référence dupliquées ou non maîtrisées ;
détecter les dépendances circulaires, couplages excessifs et frontières de domaines incohérentes ;
évaluer la normalisation et signaler les dénormalisations non justifiées ;
analyser la cohérence des conventions de nommage ;
vérifier l’utilisation des schémas PostgreSQL ;
examiner les index, vues, vues matérialisées, séquences, partitions, fonctions, procédures et triggers ;
détecter les index redondants, absents ou probablement inutiles ;
repérer les types PostgreSQL mal adaptés ou incohérents ;
examiner les colonnes techniques et les mécanismes d’audit ;
identifier les risques de sécurité, notamment sur les données personnelles et sensibles ;
proposer une architecture cible rationalisée ;
construire une trajectoire de migration progressive, réversible et compatible avec la continuité du SI.
Principes d’analyse

Pour chaque objet, vérifie notamment :

sa finalité métier ;
son batch d’origine et les modifications ultérieures ;
son propriétaire fonctionnel et technique, lorsqu’ils sont connus ;
ses producteurs et consommateurs ;
son niveau d’utilisation réel ou supposé ;
les données qu’il contient ;
ses dépendances entrantes et sortantes ;
sa conformité aux conventions retenues ;
son maintien, sa fusion, son déplacement, son renommage, sa dépréciation ou sa suppression éventuelle.

Ne recommande pas une fusion uniquement parce que deux tables ou colonnes portent des noms similaires. Vérifie d’abord :

la définition métier ;
la granularité ;
la temporalité ;
la source de vérité ;
le cycle de vie ;
les règles de mise à jour ;
les consommateurs ;
l’historisation ;
les contraintes réglementaires.

Distingue les duplications injustifiées des duplications intentionnelles, par exemple :

historique ;
cache ;
staging ;
reporting ;
snapshot ;
journalisation ;
réplication ;
séparation réglementaire ;
optimisation de performance.

## Pilote local

Peut exporter l’ensemble des données de son périmètre.

## Pilote central

Peut exporter l’ensemble des données du SI Études.

## Exports attendus

A minima :

- `etudes.csv` ; les études récapituleront l'ensemble des informations à propos des études en un seul fichier (du responsable de projet, aux heures pointées dessus, aux spécialités associées à l'étude ; tout); la clef primaire sera le numéro d'étude.
- `utilisateurs.csv` ; cette table récapitulera toutes les informations à propos d'un user rentré : son site d'affectation, sa section, son profil, ses spécialités.
- `pointage.csv` ;

Possibilité de produire une archive :

```text
export_YYYY-MM-DD.zip
```

## Règles métier

- l’export ne doit pas être limité aux colonnes visibles à l’écran ;
- les données sources doivent être exportables ;
- les identifiants doivent permettre de reconstruire les relations ;
- les intitulés de colonnes doivent être explicites ;
- les droits d’accès doivent être respectés.

## Critères de sortie

- export complet pilote central ;
- export périmétré pilote local ;
- export filtré ;
- fichier exploitable hors SI.

## Dépendance

Batch 09.

---

# 17. BATCH 12 – Profil Client et portefeuille organisme

**Statut : implémenté, recette et limites consignées dans la fiche de batch.** Périmètre détaillé : [BATCH_12.md](BATCH_12.md).
Source métier : [CDCF Client](CDCF_PROFILS/07_CLIENT_CIBLE.md).

## Branche

```bash
git checkout -b feat/12-client-portal
```

## Objectif

Permettre au Client de créer une étude puis de suivre toutes les demandes de son
organisme, avec un suivi externe limité au statut, à l’échéance communiquée et
aux commentaires explicitement destinés au Client.

## Périmètre

- Rôle CLIENT distinct, organismes et rattachements administrés, droits backend.
- Dépôt adapté au Client : référence automatique, étude Ouvert, sans droits de
  planification, d’affectation ni de validation interne.
- Portefeuille organisme et fiche externe, filtres/tris sur les données autorisées.
- Validation centrale puis circuit RP → chef de section → pilote local conservés.
- Publication contrôlée des échéances/commentaires ; aucune exposition automatique
  des historiques, charges, pointages ou documents internes.
- Reprise contrôlée des liens organisme/étude, audit et recette interorganismes.

## Décisions appliquées

Dépôt sans site avec choix du parc ; orientation et qualification centrales, puis
validation d’entrée. L’échéance proposée par le RP est communiquée automatiquement
après validation chef de section puis pilote local. Le commentaire Client facultatif
suit ce circuit, distinct des commentaires internes. Voir [ADR 0008](adr/0008-client-portal.md).
Refus/retrait, compléments et livraison documentaire restent hors lot.

## Critères de sortie

- Deux membres d’un organisme voient son portefeuille ; un autre organisme n’y accède pas.
- Dépôt → Ouvert → validation centrale → planification validée → suivi externe vérifiés.
- Accès direct, filtres, compteurs et réponses API ne divulguent aucune donnée interdite.
- Transfert de site et clôture conservent le périmètre Client ; révocation effective des accès.
- Migrations, tests backend/frontend, typage, lint et E2E utiles validés.

## Dépendances et exclusions

Socles 01/02, cycle d’étude actuel (ADR 0005 à 0007), interfaces de pilotage 04/09
et compatibilité avec les exports du batch 11. Pas de dépendance à l’atelier 08.
Documents Client, export Client, notifications, pièces jointes, brouillons,
réception contractuelle et messagerie restent hors périmètre ferme sans arbitrage.

---

# 18. BATCH 13 – Super Client

**Périmètre validé : SC-01 à SC-08.** Voir [BATCH_13.md](BATCH_13.md).

Vision externe en lecture seule des études non terminées de tous les organismes
actifs : portefeuille, synthèse cliquable, échéancier mensuel, alertes, fiche,
filtres/tris, export CSV externe et revue imprimable. ADMIN attribue le rôle ;
aucun dépôt, droit de pilote ou accès aux données internes.
Dépendance : batch 12.

---

# 19. BATCH 14 – Intégrations externes

## Branche

```bash
git checkout -b feat/14-integrations
```

## Objectif

Intégrer le SI Études à l’écosystème existant sans contaminer le cœur métier.

## Intégrations envisagées

- identité / annuaire ;
- PMI ;
- QlikSense ;
- stockage documentaire ;
- autres SI nécessaires.

## Architecture

Les intégrations doivent être isolées dans :

```text
integrations/
├── identity/
├── pmi/
├── qliksense/
└── storage/
```

## Principe

Les contraintes spécifiques à un SI externe doivent rester dans l’adaptateur concerné.

## Critères de sortie

- interfaces clairement séparées ;
- absence de logique PMI/QlikSense dispersée dans le métier ;
- gestion des erreurs externes ;
- tests des adaptateurs.

## Dépendance

Batches métier stabilisés.

---

# 20. BATCH 15 – Durcissement, recette et préparation au déploiement

## Branche

```bash
git checkout -b feat/15-hardening
```

## Objectif

Préparer le SI à la recette, à l’homologation, au déploiement et à la maintenance.

## Périmètre

- sécurité ;
- permissions ;
- audit ;
- performances ;
- gestion des erreurs ;
- logs ;
- migrations ;
- sauvegarde/restauration ;
- robustesse des exports ;
- accessibilité ;
- tests E2E ;
- revue des dépendances ;
- documentation ;
- procédure de déploiement ;
- procédure de reprise ;
- procédure de mise à jour ;
- préparation du dossier d’homologation.

## Parcours E2E de référence

Inclure le parcours Client du [batch 12](BATCH_12.md), notamment l’isolation
entre organismes et la publication contrôlée. Le parcours atelier ci-dessous
est conditionné à la réalisation du batch 08 ; ne pas le déclarer recetté sinon.

```text
Administrateur
  -> crée un utilisateur
  -> lui attribue un profil

Pilote local
  -> crée une étude
  -> affecte un responsable

Responsable de projet
  -> consulte l’étude
  -> pointe ses heures
  -> produit les données documentaires

Chef de section / BE
  -> valide les documents

Opérateur atelier
  -> ouvre le DRC
  -> exécute la gamme
  -> renseigne les contrôles

Pilote local
  -> constate l’avancement et la charge

Pilote central
  -> visualise les données consolidées
  -> exporte les données
```

## Critères de sortie

- parcours E2E nominal validé ;
- RBAC vérifié ;
- migrations reproductibles ;
- sauvegarde/restauration testées ;
- logs exploitables ;
- documentation à jour ;
- procédure de déploiement établie ;
- aucune anomalie bloquante connue.

## Dépendance

Tous les batches précédents.

---

# 21. Ordre recommandé de réalisation

Le batch 12 Client est ajouté le 25 septembre 2026, avant les intégrations et le
durcissement. Le Super Client est ajouté en batch 13, autorisé ; intégrations
et durcissement deviennent les batches 14 et 15. Les batches 00 à 11 conservent leur
numérotation. Le batch 08 reste reporté par décision utilisateur ; son lancement
exige une demande distincte et ne conditionne pas le batch Client.

L’ordre nominal est présenté ci-dessous (08 demeure reporté) :

```text
00
↓
01
↓
02
↓
03
↓
04
↓
05
↓
06
↓
07
↓
08
↓
09
↓
10
↓
11
↓
12 (Client)
↓
13 (Super Client)
↓
14 (Intégrations)
↓
15 (Durcissement)
```

Certaines branches peuvent être engagées en parallèle après stabilisation de leurs dépendances :

```text
             ┌── 06 -> 07 -> 08
02 -> 03 -> 04
             └── 09 -> 10 -> 11

01 ------------------------> administration
```

L’intégration externe doit rester tardive :

```text
métier stabilisé
      ↓
     14
      ↓
     15
```

---

# 22. Jalons fonctionnels majeurs

## Jalon A – Socle technique opérationnel

Batches :

- 00 ;
- 01.

Résultat :

- application démarrable ;
- utilisateurs ;
- profils ;
- référentiels ;
- parcs ;
- priorités de parcs ;
- RBAC.

## Jalon B – Premier cœur métier utilisable

Batches :

- 02 ;
- 03.

Résultat :

- création d’étude ;
- affectation ;
- portefeuille ;
- pointage ;
- heures consommées ;
- reste à charge ;
- tableau de bord RP.

Ce jalon constitue le **premier remplacement fonctionnel significatif d’Access**.

## Jalon C – Pilotage local

Batches :

- 04 ;
- 05.

Résultat :

- plan de charges ;
- capacité ;
- filtres ;
- indicateurs ;
- aide à l’affectation.

## Jalon D – Production documentaire et atelier

Batches :

- 06 ;
- 07 ;
- 08.

Résultat :

- numérotation documentaire ;
- génération ;
- validation ;
- DRC numérique ;
- saisie des contrôles atelier.

## Jalon E – Pilotage central

Batches :

- 09 ;
- 10 ;
- 11.

Résultat :

- vision multi-sites ;
- pilotage par parc ;
- simulation ;
- export complet des données.

## Jalon F – Ouverture au Client

Batch : 12.

Résultat : dépôt d’une étude, portefeuille de l’organisme et suivi externe
cloisonné ; validation centrale et circuit de production conservés.

## Jalon G – Super Client

Batch : 13. Suivi externe transversal des besoins et engagements.

## Jalon H – Intégration et préparation au déploiement

Batches :

- 14 ;
- 15.

Résultat :

- intégrations SI ;
- sécurité ;
- recette ;
- documentation ;
- déploiement ;
- homologation.

---

# 23. Prompt standard à utiliser au début de chaque batch

```text
Tu vas travailler exclusivement sur le BATCH XX.

Lis impérativement avant toute action :
- AGENTS.md
- docs/CDCF.md
- docs/ROADMAP.md
- docs/ARCHITECTURE.md
- docs/DATA_MODEL.md
- docs/PERMISSIONS.md
- les ADR concernés
- le code existant.

Le CDCF décrit la cible finale.
Le présent batch décrit le périmètre autorisé de cette itération.

Ne développe aucune fonctionnalité appartenant aux batches suivants.

Première étape :
1. reformule le périmètre fonctionnel du batch ;
2. inspecte l’existant ;
3. identifie les modèles concernés ;
4. identifie les endpoints nécessaires ;
5. identifie les composants frontend nécessaires ;
6. identifie les permissions concernées ;
7. identifie les migrations Alembic nécessaires ;
8. propose les tests ;
9. présente le plan d’implémentation.

Ne commence pas le code avant d’avoir présenté ce plan.

Pendant l’implémentation :
- respecte strictement AGENTS.md ;
- reste dans le périmètre du batch ;
- réutilise l’existant ;
- n’anticipe pas les fonctions futures ;
- n’effectue pas de refactoring massif hors périmètre ;
- maintiens le typage ;
- maintiens les tests ;
- n’introduis aucune dépendance sans justification.

Si une fonctionnalité du CDCF appartient à un batch ultérieur :
- prévois uniquement les interfaces ou structures strictement nécessaires si elles sont indispensables ;
- n’implémente pas la fonctionnalité ;
- inscris-la dans la liste « hors périmètre / travaux futurs ».

Si tu identifies une contradiction entre le batch, le CDCF et l’architecture :
- ne prends pas seul une décision structurante ;
- expose le problème ;
- propose les options ;
- attends validation avant de modifier l’architecture.

À la fin du batch :
- exécute les tests backend ;
- exécute les tests frontend ;
- exécute les linters ;
- vérifie le typage ;
- vérifie les migrations ;
- indique les critères de recette validés ;
- liste les fichiers modifiés ;
- indique les limites connues ;
- ne commence pas le batch suivant.

La qualité, la traçabilité et les tests priment sur la quantité de code produite.
```

---

# 22. Définition de terminé

Un batch est considéré comme terminé uniquement lorsque :

- le périmètre fonctionnel est intégralement implémenté ;
- les critères de recette sont satisfaits ;
- les tests unitaires passent ;
- les tests API passent ;
- les tests frontend passent ;
- les tests E2E nécessaires passent ;
- les linters passent ;
- le typage passe ;
- les migrations sont reproductibles ;
- les permissions sont testées ;
- les modifications structurantes sont historisées ;
- la documentation technique nécessaire est mise à jour ;
- aucun développement du batch suivant n’a été anticipé.

---

# 23. Principe de gouvernance technique

Le développement doit conserver en permanence les principes suivants :

> **Le CDCF définit la cible.**

> **La roadmap définit l’ordre de construction.**

> **Le batch définit le périmètre autorisé de l’itération.**

> **AGENTS.md définit les règles permanentes de développement.**

> **Les tests définissent ce qui doit continuer à fonctionner.**

Ce cadre doit permettre d’utiliser Cursor comme accélérateur de développement tout en conservant la maîtrise de l’architecture, du métier, de la sécurité et de la maintenabilité du SI.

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

## Correction — Sauvegarde des brouillons

Le dernier brouillon peut être enregistré sans changer son indice via
PUT `/documents/{id}/versions/{version_id}/draft`. Le contenu incomplet est accepté
en brouillon ; les opérations et contrôles doivent être complétés pour soumettre.
Chaque sauvegarde est historisée avec les valeurs avant/après. Une empreinte
obligatoire protège sauvegarde et soumission contre les modifications concurrentes.
Après soumission, le contenu reste figé. Une nouvelle version explicite reprend
le titre et la description de la création ; les motifs sont générés côté serveur.
Aucune migration nécessaire : les données existantes sont conservées.

## Correction du périmètre pilote central (0017)

PILOTE_CENTRAL n’accède plus au contrôle hebdomadaire, à Équipe et capacités,
ni à l’aide à l’affectation locale. Les liens et accès directs sont bloqués.
`time_reviews.manage` et `assignments.manage` sont réservées à ADMIN, PILOTE_LOCAL
et CHEF_SECTION ; `workforce.manage` est retirée du PILOTE_CENTRAL. Les indicateurs
capacitaires et le plan de charges centraux restent accessibles, ainsi que la
création des études. L’aide centrale du batch 10 n’est pas implémentée.

Complément batch 10 : plan central croisé par site/spécialité, site/parc et site/nature ;
diagnostic des tensions locales distinguant charge non ventilée et surcharge.
Six natures métier, migration 0019 et classement historisé des études.
Les propositions de ventilation, matrice mensuelle et redistribution guidée sont
consignées dans BATCH_10.md et restent à choisir avant implémentation.

Ventilation batch 10 réalisée (0020) : deux spécialités distinctes par étude, pourcentages
sommant exactement à 100 %, modifiables par le chef de section et le pilote local sur
leur périmètre (ADMIN pour tests). Les charges ventilées utilisent le reste à charge
courant dans les plans et simulations consultatives. Les études historiques restent à qualifier.
Les propositions de matrice mensuelle et redistribution guidée restent en attente.

La description du batch 10 ci-dessus remplace les mentions historiques de scénarios
appliqués au réel et les propositions de redistribution guidée : aucun outil de
transfert n’est prévu dans le périmètre actuel.

### Ajustement frontend validé — Responsable de projet

Trois vues Mon pointage / Mes études / Mon activité ; grille hebdomadaire lundi–vendredi
avec totaux, sauvegarde atomique et état du contrôle, portefeuille compact et historique
mensuel. Aucun nouveau batch ni changement de permission. Détails et recette :
[FRONT_RESPONSABLE_PROJET.md](front/FRONT_RESPONSABLE_PROJET.md).


## Correction transversale — nature et menus des portefeuilles

La nature de l’étude est obligatoire dès sa création, y compris par le Client.
Les anciens booléens RAC/Innovation sont retirés du SI courant (migration 0029),
sans retirer les natures RAC et Innovation/MCO-T ou Innovation/Hors MCO-T.
Cette correction remplace les mentions historiques de ces deux cases à cocher.

Un clic sur l’en-tête ouvre un menu commun de filtre et de tri ; les tris restent
cumulables. Ordre interne : Statut, Étude, Parc, Nature, Priorité, Échéance, Charge,
Site, Spécialités. Le Client conserve seulement ses colonnes externes autorisées.
Les commandes du plan n’affichent plus deux libellés, et la liste d’études d’une
cellule de la carte de chaleur réutilise le tableau commun.
Voir [FRONT_FILTRES.md](front/FRONT_FILTRES.md).


## Batch 13 — périmètre validé

Les huit propositions SC-01 à SC-08 sont retenues ; lecture seule des études
externes actives de tous les organismes actifs, sans données internes. Voir
[BATCH_13.md](BATCH_13.md) pour les fonctions, permissions, fixtures et recette.

## Correction transversale — présentation DSFR

Intégration demandée après le batch 13 : ressources officielles locales 1.15.3,
en-tête et pied de page communs, navigation responsive, thème métier partagé
pour tous les profils et impression des revues harmonisée. Les fonctionnalités
et habilitations des batches restent inchangées. Ce travail n’ouvre pas de nouveau
batch métier. Voir [DESIGN_SYSTEM.md](front/DESIGN_SYSTEM.md) pour la recette et les limites.

### Audit DSFR — correction n°1 : contrats communs

Socle typé de champs, boutons, badges/tags, messages, tableaux, modales et onglets ;
adoption dans les composants partagés existants, avec tests des interactions et
de non-régression. Voir [DSFR_COMPOSANTS.md](front/DSFR_COMPOSANTS.md) et le
[suivi de l’audit](front/AUDIT_DSFR.md). Les autres corrections
DSFR et les prochains batches métier restent distincts et ne sont pas lancés.

### Maintenance frontend — correction DSFR n°2

Correction des légendes des tableaux, des associations onglets/panneaux et des
annonces des filtres ; cases à cocher d’administration et couleur CSS capacitaire.
Aucune règle métier ni migration de base modifiée. Recette et limites dans
[AUDIT_DSFR](front/AUDIT_DSFR.md) et [DSFR_COMPOSANTS](front/DSFR_COMPOSANTS.md).

### Maintenance frontend — correction DSFR n°3

Navigation ADMIN/locale regroupée sous huit entrées principales maximum,
pagination numérotée partagée et remplacement du faux indicateur d’étapes par
l’explication du cycle métier. Voir [AUDIT_DSFR](front/AUDIT_DSFR.md) et les
[contrats de composants](front/DSFR_COMPOSANTS.md). Aucun batch métier ajouté.

### Maintenance frontend — correction DSFR n°4

Fiches, détails de simulation et revue transformés en vues de contenu avec retour,
conservation de l’état et parcours de focus partagé. Historiques et impacts complexes
visibles sans accordéon ; impression de revue préservée. Voir [AUDIT_DSFR](front/AUDIT_DSFR.md).

### Maintenance frontend — correction DSFR n°5

Palettes graphiques DSFR partagées, contrastes mesurés, états de carte explicites,
figures sourcées et tableaux alternatifs pour histogramme et trajectoires. Fonctionnement
hors ligne conservé ; aucun calcul métier modifié. Voir [AUDIT_DSFR](front/AUDIT_DSFR.md).
