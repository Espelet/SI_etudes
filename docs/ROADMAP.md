# ROADMAP – SI ÉTUDES SMITer

## 1. Objet du document

Cette roadmap organise le développement incrémental du **SI Études du SMITer**, plateforme web destinée à remplacer progressivement les fonctions actuellement assurées par la base Access, à compléter ou remplacer le périmètre SMITer de GAEL, et à fournir un outil de pilotage métier adapté à la maîtrise d’œuvre.

Le développement est organisé par **batches fonctionnels successifs**. Chaque batch constitue un périmètre fermé, devant être développé, testé et validé avant d’engager le suivant.

Le principe directeur est le suivant :

> **Le responsable de projet produit la donnée ; le niveau local pilote la production ; le niveau central pilote le processus et administre fonctionnellement l’outil.**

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
- `PILOTE_LOCAL` ;
- `PILOTE_CENTRAL`.

Le `PILOTE_CENTRAL` agit également comme **administrateur fonctionnel du SI Études**.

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
| **12** | Intégrations externes | Connexion à l’écosystème SI |
| **13** | Durcissement et recette | Préparation au déploiement et à l’homologation |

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
- RAC oui/non ;
- innovation oui/non ;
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
- les pilotes locaux et pilotes centraux ont la possibilité de modifier les données d'une étude ;
- un devis validé par le pilote local permet au responsable de projet d'ajouter la date de fin planifiée et les heures de travail planifiées ;
- l’affectation est historisée.

## Profils concernés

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

Implémenté : voir [la recette et les règles de calcul](BATCH_04.md).

## Branche

```bash
git checkout -b feat/04-local-planning
```

## Objectif

Donner aux chefs de section, chefs de BE et pilotes locaux les moyens de piloter la charge et la capacité.

## Modèles principaux

- Capacity ;
- PlanningPeriod.

## Fonctions

Visualiser la charge :

- par responsable de projet ;
- par période ;
- par spécialité ;
- par parc ;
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

Implémentation livrée : [recette, règles de classement et limites](BATCH_05.md).
Validation PostgreSQL et E2E restant à exécuter dans un environnement autorisé.
Les profils `CHEF_BE` et `CHEF_SECTION` sont fusionnés dans `PILOTE_LOCAL`
par la migration 0010 ; le périmètre local couvre tout le site.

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
- expérience ou spécialisation sur le parc ;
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

Réserver un identifiant documentaire unique pour :

- plans de définition ;
- gammes opératoires ;
- plans de contrôle ;
- dossiers de réparation et de contrôle ;
- documents RAC ;
- autres types documentaires paramétrables.

## Règles métier

- identifiant unique ;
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

## Branche

```bash
git checkout -b feat/07-document-generation-workflow
```

## Objectif

Générer automatiquement les documents normalisés à partir des données structurées et mettre en place le circuit de validation.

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

- génération d’un DOCX depuis les données ;
- production éventuelle d’un PDF ;
- soumission à validation ;
- validation ou refus ;
- historisation de la décision.

## Dépendance

Batch 06.

---

# 13. BATCH 08 – Dossier numérique atelier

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

# 15. BATCH 10 – Simulation et aide à la décision centrale

## Branche

```bash
git checkout -b feat/10-central-simulation
```

## Objectif

Permettre au pilote central de tester des scénarios sans modifier immédiatement le plan réel.

## Simulations possibles

- ajout de nouvelles études ;
- modification de priorité ;
- modification de capacité ;
- changement de délai ;
- redistribution entre sites ;
- changement de priorité d’un parc.

## Critères pris en compte

```text
priorité étude
× priorité parc
× charge disponible
× compétences nécessaires
× échéance client
```

## Principe métier

Une simulation reste séparée du plan réel jusqu’à validation explicite.

## Critères de sortie

- création d’un scénario ;
- calcul de l’impact ;
- affichage des surcharges et capacités ;
- comparaison avant/après ;
- absence de modification du plan réel sans validation.

## Dépendance

Batch 09.

---

# 16. BATCH 11 – Export CSV complet

## Branche

```bash
git checkout -b feat/11-csv-export
```

## Objectif

Garantir la maîtrise, la portabilité et la réversibilité des données.

## Pilote local

Peut exporter l’ensemble des données de son périmètre.

## Pilote central

Peut exporter l’ensemble des données du SI Études.

## Exports attendus

A minima :

- `studies.csv` ;
- `users.csv` ;
- `vehicle_parks.csv` ;
- `time_entries.csv` ;
- `assignments.csv` ;
- `capacities.csv` ;
- `documents.csv` ;
- `operations.csv` ;
- `operation_controls.csv`.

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

# 17. BATCH 12 – Intégrations externes

## Branche

```bash
git checkout -b feat/12-integrations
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

# 18. BATCH 13 – Durcissement, recette et préparation au déploiement

## Branche

```bash
git checkout -b feat/13-hardening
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

```text
Pilote central
  -> crée un utilisateur
  -> lui attribue un profil

Pilote local
  -> crée une étude
  -> affecte un responsable

Responsable de projet
  -> consulte l’étude
  -> pointe ses heures
  -> produit les données documentaires

Pilote local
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

# 19. Ordre recommandé de réalisation

L’ordre recommandé est :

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
12
↓
13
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
     12
      ↓
     13
```

---

# 20. Jalons fonctionnels majeurs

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

## Jalon F – Intégration et préparation au déploiement

Batches :

- 12 ;
- 13.

Résultat :

- intégrations SI ;
- sécurité ;
- recette ;
- documentation ;
- déploiement ;
- homologation.

---

# 21. Prompt standard à utiliser au début de chaque batch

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
