# Batch 04 — Pilotage, plan de charges et équipe

## Utilisation

Après `make up-dev-admin` (migration 0009), trois écrans sont accessibles :

- **Pilotage** : choisir deux dates, consulter les fiches et indicateurs sans
  création ni enregistrement de période.
- **Plan de charges** : projection automatique d'aujourd'hui à la dernière fin
  planifiée (ou souhaitée) des études non terminées du périmètre. Les filtres ne
  raccourcissent pas cet horizon. Les données par jour et par étude préparent le
  futur graphique ; le détail chronologique est consultable sous forme de tableau.
- **Équipe et capacités** : consulter les personnes du bureau d'études, régler
  le plafond journalier, la disponibilité par mois et les spécialités pondérées.

Le pilote local et le chef de BE disposent de tout leur site ; le chef de section
reste dans sa section. Le pilote central a une vue transverse. Le bouton
**Préparer les données de test** conserve les scénarios fictifs. Les rôles locaux
simulés utilisent le périmètre de démonstration sans rattachement obligatoire de
l'administrateur ; celui-ci peut aussi tester sa maquette depuis Équipe.

## Filtres et données

Filtres communs : site, section, responsable, parc, priorité du parc et de l'étude,
spécialité requise, statut, RAC, innovation, référence, titre, recherche dans le
besoin, client, bénéficiaire, prescripteur, contact, budget, plages de dates et de
charges prévues/consommées/restantes, retard et replanification. Tri croissant ou
décroissant sur les principaux champs, y compris les libellés du site, de la
section et des spécialités.

Une consultation inclut les études dont les dates recouvrent l'intervalle ou
ayant reçu un pointage dans celui-ci. Elle distingue le consommé cumulé du
consommé dans l'intervalle. Le reste et les statuts reflètent l'état actuel.

## Règles de calcul

Plafond journalier : **7,6 h par défaut**, paramétrable entre 0 et 24 h. Le total
des pointages études et hors études ne peut le dépasser. Les données historiques
ne sont pas réécrites lorsqu'il change.

Capacité : jours du lundi au vendredi × plafond journalier × taux mensuel.
Chaque mois est réglable de **0 à 100 %**, 100 % en l'absence de réglage.
Sans calendrier de jours fériés, les taux doivent tenir compte des indisponibilités.
Le taux mensuel ne réduit pas le plafond de saisie des pointages.

Au plus **deux spécialités distinctes**, avec un total de **100 % maximum**.
Le solde reste non spécialisé. Un filtre de spécialité pondère la capacité par
sa part ; il sélectionne les études qui requièrent cette spécialité, dont la
charge entière reste affichée faute de ventilation de charge par spécialité.
Les liens existants démarrent à 0 %, sans répartition arbitraire.

Le reste positif connu d'une étude non terminée est réparti uniformément sur
les jours du lundi au vendredi entre son début restant et sa fin. Les études en
retard sont reportées au premier jour ouvré à venir. L'arrondi distribué préserve
la totalité du reste. Les études sans estimation sont signalées ; leur charge
inconnue n'est pas inventée. Disponible = capacité − charge. Aucun taux n'est
calculé en cas de capacité nulle.

Les anciennes routes de périodes restent compatibles et leurs données conservées.
Les nouveaux écrans et calculs n'en dépendent plus. Aucune affectation automatique
ni génération de graphique n'est ajoutée à cette évolution.

## Recette et fichiers

Backend : `planning/reporting.py`, `planning/workforce.py`, repository et routes,
modèles utilisateurs et maquette, migration `0009_daily_capacity.py`, plafond
dans le service de pointage. Frontend : `ReportWorkspace`, `LocalWorkspace`,
`WorkforceWorkspace`, navigation et validation des spécialités administratives.

Les tests couvrent les taux à 0/50/100 %, le changement de mois, les jours de
semaine, la conservation du reste projeté, les pourcentages et le nombre de
spécialités, le plafond cumulé de pointage, les refus hors BE, les filtres et
l'absence de période enregistrée. Les tests React couvrent les trois écrans ;
le parcours Playwright consulte le plan puis une période libre.

Commandes : `make test-backend`, `make test-frontend`, `make lint`,
`make typecheck`, `make check-migrations`, `make test-e2e`.

Validation de cette évolution : 38 tests backend, 14 tests React et 2 parcours
Playwright réussis. Migration aller-retour et contrôle Alembic, Ruff, mypy,
ESLint, TypeScript, formatage et compilation frontend validés. Les tests ont
utilisé des bases PostgreSQL temporaires distinctes pour l'intégration et le
navigateur ; les conteneurs de développement n'ont pas été redémarrés ici.

## Création d’études par les pilotes

« Créer une étude » est disponible dans la navigation du pilote local et central.
Tous les champs structurants du modèle StudyWrite sont saisis ; les heures
consommées et restantes restent calculées. La priorité du parc est affichée
depuis le référentiel, sans copie dans l’étude. Le site local est contrôlé côté
serveur, comme la cohérence section/RP et les compétences requises. Une création
est historisée. Le formulaire peut recevoir le besoin et le RP choisis dans
la simulation du batch 05 sans ressaisie. Aucune migration supplémentaire.

## Filtres locaux et contrôle hebdomadaire (0011)

`GET /planning/filter-options` fournit uniquement les sites et sections du
périmètre et les personnes ayant le rôle RP. Les références inactives restent
filtrables pour consulter les études historiques. Les routes overview/load-plan
refusent les identifiants de site, section ou RP hors périmètre (403).

L’entrée « Contrôle hebdomadaire » ouvre la semaine précédente. Choisir son
lundi pour consulter une autre semaine. Tous les RP actuellement rattachés au
site sont présentés, y compris ceux sans pointage ou désactivés. Le pilote central
voit tous les sites ; le mode de test local reste limité au site de démonstration.

La semaine civile va du lundi au dimanche pour inclure tout pointage ; la règle
capacitaire lundi-vendredi reste inchangée. Chaque fiche affiche les totaux
journaliers et hebdomadaires, les études et activités hors étude. La confirmation
explicite, avec observation facultative, est possible après la fin de la semaine.
Une semaine vide peut être contrôlée après examen ; aucun volume obligatoire
n’est déduit automatiquement de la capacité mensuelle.

`GET /planning/weekly-reviews?week=YYYY-MM-DD` consulte sans écrire.
`POST /planning/weekly-reviews/{rp}/{lundi}` confirme la version examinée.
La migration 0011 ajoute une ligne de dernier contrôle par RP/semaine. Chaque
confirmation est aussi historisée dans audit_logs avec le détail examiné.
Une modification, un ajout ou un retrait de pointage change son empreinte :
l’écran indique À recontrôler ; une confirmation fondée sur une ancienne version
est refusée (409). Aucun verrouillage des saisies du RP n’est ajouté.
Le périmètre suit le rattachement actuel du RP ; pas de reconstitution des anciens
rattachements ni d’envoi automatique de rappel dans cette évolution.

Recette : comparer les listes de filtres de deux sites ; refuser un filtre forcé
hors site ; contrôler une semaine passée ; corriger un pointage en tant que RP ;
vérifier À recontrôler et la conservation du journal ; refuser la validation de
la semaine en cours et les actions de contrôle d’un RP. Tests unitaires et tests
React ajoutés ; tests d’intégration préparés pour PostgreSQL.

Validation de cette évolution : 17 tests React et 7 tests backend ciblés passent ;
lint, typage, formatage et build frontend réussis. La génération SQL hors connexion
jusqu’à 0011 réussit. L’exécution des migrations sur PostgreSQL, les tests
d’intégration et la recette E2E restent à réaliser : accès Docker refusé dans
l’environnement de développement de l’agent. Commandes : `make test-backend`,
`make check-migrations`, `make test-e2e`.

Fichiers principaux : `planning/review.py`, `review_repository.py`, modèle
WeeklyReview et migration 0011 ; `planning/reporting.py`, `studies/options.py`,
`ReportWorkspace.tsx`, `WeeklyReviewWorkspace.tsx`, navigation et tests associés.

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

Validation du rétablissement : 18 tests frontend et 7 tests backend ciblés
réussis ; lint, typage, formatage et build frontend réussis. SQL de migration
généré hors connexion jusqu’à 0012. La recette PostgreSQL/E2E reste à exécuter
dans Docker ; le socket reste inaccessible dans l’environnement de l’agent.
Les tests d’intégration ajoutés couvrent l’affectation au chef, son pointage,
son portefeuille et le refus de filtres/créations visant une autre section.
