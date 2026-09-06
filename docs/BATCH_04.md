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
