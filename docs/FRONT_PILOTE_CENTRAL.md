# Frontend du pilote central

## Organisation actualisée

Pilotage regroupe désormais **Portefeuilles d’études** et **Plan de charges** ; la
Synthèse de pilotage est supprimée. Les filtres sont conservés entre les pages.
Le plan affiche un seul ensemble de filtres, sans période, consommé total ni
tableau de dépassements par site. Ces suppressions concernent uniquement le front.
La carte et ses fiches restent disponibles ; les priorités de parc puis d’étude
sont triées P0, P1, P2. Les descriptions ci-dessous retracent les étapes antérieures.

## Simulation par site — organisation et priorité

Deux vues : **Choisir les sites** présente les diagnostics et la sélection de deux
à trois sites ; **Trajectoires mensuelles** conserve cette sélection et compare
les spécialités avec une échelle commune. Les alertes sont regroupées par mois.
Les boutons mensuels des trajectoires et les alertes ouvrent le même tableau des
études concurrentes : référence, titre, parc/priorité, priorité étude, statut,
blocage, fin planifiée et reste à charge global. Les priorités P0 apparaissent d’abord.

Règles confirmées par l’utilisateur :

- Parc prioritaire en premier (P0, P1, P2), puis priorité de l’étude. Une priorité
  égale ou supérieure est protégée ; seuls les travaux moins prioritaires et
  suffisamment renseignés peuvent être déplacés.
- Allocation mensuelle : utiliser d’abord les heures libres, puis remplacer si
  nécessaire la charge moins prioritaire. Le plafond de chaque mois et spécialité
  est `max(MACAP, charge initialement planifiée)`. La MACAP humaine reste inchangée.
- Les heures retirées sont reportées dans les mois suivants avec le même plafond.
  Les sources, destinations et volumes sont affichés. Les heures sans créneau
  restent explicites : aucune charge ne disparaît du bilan.
- La demande doit tenir avant la date souhaitée (aucune date planifiée à saisir).
  Le déficit est calculé après priorisation. L’horizon de consultation couvre le
  plan existant ou l’échéance demandée, augmenté de douze mois pour les reports ;
  un reliquat au-delà de cet horizon reste affiché sans inventer une date.
- La simulation ne modifie ni étude, ni affectation, ni maquette en base.

Les reports peuvent retarder les études déplacées. La capacité suffisante pour la
nouvelle étude ne garantit donc pas les échéances du portefeuille. Les diagnostics
restent à confirmer localement (disponibilité des RP, dépendances et blocages).
La précision affichée reste mensuelle ; les jours ouvrés servent à calculer les
budgets, y compris pour un début ou une échéance en cours de mois.

Fichiers concernés : SimulationResults, SimulationComparison, types de simulation,
SiteAssignmentService et simulation_allocation ; tests associés. Aucun changement
de schéma. Recette : sélection conservée, détail depuis les deux vues, plafonds,
priorités égales protégées, priorité parc dominante, déficit et conservation des heures.

## Changements livrés

Pilotage comporte deux sous-onglets : Synthèse de pilotage et Portefeuille d’études.
La sélection de période et les filtres sont communs. Le portefeuille est celui du
périmètre autorisé du pilote central, pas une affectation personnelle de RP.
La synthèse croise les sites en lignes et les spécialités en colonnes. Une cellule
présente le reste à charge connu ; un sélecteur permet de consulter les capacités
de la période. Le reste à charge décrit l’état courant des études sélectionnées,
pas une charge projetée sur la période. Les données incertaines sont signalées et
ne sont pas additionnées entre spécialités. Les consommés historiques ne sont pas
artificiellement ventilés. Le libellé affiché « non terminées » devient « En cours »,
sans modification du calcul ni des clés de l’API.

Le plan central conserve ses diagnostics mensuels et ses filtres. Les fiches et
références d’études sont retirées de cet écran. Les répartitions parc/nature sont
regroupées dans un volet dépliable. Le plan local conserve sa présentation.

La simulation regroupe les champs en deux colonnes sur grand écran et une sur mobile.
Les pourcentages démarrent à 50/50 ; modifier l’un complète l’autre à 100 %.
Une barre représente la répartition. Les résultats sont des cartes classées selon
l’ordre renvoyé par le serveur, avec charge ajoutée, dépassement supplémentaire,
capacités manquantes et incertitudes. Le détail mensuel avant/après est dépliable,
avec barres à échelle commune et repère de capacité. L’absence de dépassement
supplémentaire n’implique pas l’absence de surcharge préexistante. Modifier le besoin
efface le résultat précédent. Aucune action de transfert ou d’enregistrement ajoutée.

## Graphiques mensuels : choix validé et implémenté

La carte de chaleur est désormais la vue d’entrée du plan central : lignes site et
spécialité, colonnes mensuelles chronologiques, taux charge/capacité et heures.
Un clic (ou activation clavier) ouvre une fenêtre avec l’histogramme mensuel de ce
couple, une ligne de capacité et les dépassements en rouge. Le mois choisi est mis
en évidence. Un tableau reprend les valeurs pour une lecture précise et accessible.
Les cellules absentes sont marquées — et interrompent la ligne du graphique ; les
capacités nulles sont explicitement nommées, sans division par zéro. Les données
incertaines sont hachurées et accompagnées d’un avertissement. Aucune référence
d’étude n’est exposée dans la carte ou le détail. Les filtres existants s’appliquent.

Alternatives présentées lors du choix :

1. **Carte de chaleur multisite** : lignes site × spécialité, colonnes mois.
   Chaque cellule affiche le taux charge/capacité et le dépassement en heures.
   Teinte neutre/verte sous la capacité, rouge au-dessus de 100 %, marque distincte
   pour capacité nulle ou données incertaines. Sélection d’une cellule pour consulter
   le détail. Cette vue est la plus rapide pour repérer où et quand discuter d’une
   répartition de charge. La couleur est toujours accompagnée d’un chiffre/texte.
2. **Histogramme mensuel charge/capacité** : sélection d’un site et d’une spécialité,
   barres de charge et ligne de capacité, dépassement identifiable dans chaque mois.
   Adapté à l’analyse détaillée d’un pic et à son évolution ; moins adapté pour
   comparer simultanément beaucoup de sites.
3. **Petits graphiques comparables par site** : spécialité sélectionnée, un histogramme
   par site, mêmes axes et mêmes mois. Très utile pour comparer les marges d’accueil
   entre sites ; requiert plus de place si les sites sont nombreux.

Recommandation : carte de chaleur en entrée, puis histogramme du couple sélectionné.
Les cellules absentes restent absentes (pas zéro), une capacité nulle ne produit pas
de taux infini affiché, et les données non ventilées sont signalées comme incertaines.
Les mois sont strictement chronologiques. Le mois courant couvre seulement l’horizon
restant. Les graphiques utiliseront les diagnostics mensuels existants, sans estimation
journalière supplémentaire. Le choix carte de chaleur + histogramme est implémenté ;
la variante de petits graphiques par site reste une alternative non implémentée.

## Recette

- Vérifier la séparation synthèse/portefeuille et la conservation des filtres.
- Comparer une cellule site/spécialité au reste à charge renvoyé par le serveur ;
  vérifier les cellules absentes et le signalement des données incertaines.
- Contrôler l’absence de fiches et références d’études dans le plan central.
- Simuler deux spécialités 80/20, ouvrir le détail d’un site, comparer les valeurs
  avant/après et vérifier que modifier le besoin retire les résultats.
- Vérifier les droits inchangés et la présentation des écrans locaux.

Fichiers : ReportWorkspace, CentralSummary, CapacityMonths, SiteAssignmentWorkspace,
SimulationResults, formatHours et tests des écrans centraux. Aucune migration ni
nouvelle dépendance. Validation : tests frontend, lint, typage, build et contrôle
de santé du frontend Docker ; les calculs et permissions backend sont inchangés.

### Lecture des conséquences des reports

Les conséquences sont regroupées par étude dans un tableau : priorités, volume,
trajets mensuels par spécialité, mois de fin initial et mois de fin simulé. Le
mois estimé est le plus tardif entre la fin initiale et tous les reports de
l’étude, y compris les autres spécialités. Toute heure sans créneau rend la fin
indéterminée. Il s’agit d’une estimation mensuelle, sans modification du plan réel.
Le détail d’un mois présente d’abord le besoin simulé, puis les études déplacées
concernées et leurs fins estimées, avant le tableau complet des études concurrentes.

Les reports par spécialité sont désormais résumés par volume total et passage du
mois de fin initial au mois de fin simulé, sans liste des mouvements mois par mois.
Le détail mensuel avant/après masque les lignes dont la charge reste identique ;
les alertes de déplacement restent accessibles même si une substitution ne change
pas le total mensuel. Une valeur avant inconnue reste visible.

### Cycle d’étude et changement de site — 0027

Les fiches comportent le circuit de propositions, l’indice courant et les décisions
historisées. Le central dispose de « Changer de site » avec confirmation de la
réinitialisation du circuit. L’ancien plan et les affectations sont conservés dans
l’audit ; le plan courant et l’affectation sont retirés. Voir ADR 0007.

Validation de cette correction : 55 tests frontend, 62 tests unitaires backend,
5 tests d’intégration PostgreSQL (workflow, création, compteur, migrations), build,
lint et typage. Les E2E navigateur n’ont pas été relancés ; le parcours est vérifié
par les tests API et les tests de composants. Sauvegarde locale avant migration.

### Fiche RP — actions contextuelles

Pour une étude en cours, « Demander une replanification » ouvre le formulaire sans
modifier le statut ni écrire en base. La soumission de la proposition déclenche
le circuit existant. Pour une étude à replanifier, le formulaire est ouvert en tête
de fiche, avant les informations détaillées. La première planification reste ouverte
pour une étude à planifier. Une proposition déjà en validation reste affichée en attente.

« Signaler un blocage » ouvre sa propre justification et son bouton de confirmation.
Le bouton initial n’exige plus un commentaire préalable dans un autre champ ; seule
la confirmation exige le motif. Aucun changement de permissions ni de migration.

Le changement de site central est désormais accessible en bas de fiche via
« Affecter à un autre site », qui révèle le choix et sa confirmation. L’indice
est regroupé après le calendrier dans « Planification validée », avec un historique
dépliable des replanifications validées : indice, charge, fin et commentaire.
Les propositions en attente ou refusées restent dans l’historique des décisions.

Correction du transfert : le statut devient directement **À planifier**, sans
nouvelle validation centrale préalable. L’historique affiche « Changement de site :
site de départ ==> site d’arrivée ». Les noms des sites sont conservés à la date
du transfert ; les événements plus anciens sont affichés à partir des sites référencés.

### Jeu de travail recalé sur la MACAP — 8 septembre 2026

Commande `python -m app.rebalance_working` : essai transactionnel sans enregistrement ;
`--apply` applique et audite le résultat. Les études sont ordonnées par priorité de
parc puis d’étude et placées dans des fenêtres mensuelles respectant les capacités
existantes par site et spécialité. Charges, consommés, personnel et MACAP ne changent
pas. Le début et la fin planifiée sont recalés ; la fin souhaitée est repoussée au
nouveau début uniquement si nécessaire à la cohérence des dates.
Les études DEMO sans spécialité sont ventilées sur les capacités existantes du site.
Le moteur réel des plans contrôle l’absence de surcharge avant tout commit.
Cette opération est un recalage de fixtures audité, pas une validation métier du RP.
Les anciens indices et demandes du workflow restent historiques.

La carte de chaleur est limitée au mois courant et aux 17 mois suivants. Le gradient
continu va du vert (0 %) au jaune (50 %) puis au rouge (100 %) ; la couleur sature
à 100 %, mais les taux et dépassements réels restent affichés. Capacité nulle et
données incertaines conservent leurs indications distinctes. Le calcul backend et
les données au-delà de cet horizon restent inchangés.

### En-têtes des portefeuilles

Chaque colonne de données dispose d’un filtre et d’un tri dans son en-tête.
Les filtres se cumulent avec le périmètre et les filtres de la page, avant pagination.
Les dates et restes à charge sont triés chronologiquement/numériquement ; les
estimations inconnues restent en fin de tri. La réinitialisation du tableau conserve
les filtres de page. « Site » remplace Responsable/site/section. « Spécialités »
affiche chaque libellé avec sa part ; une ventilation absente indique À qualifier.
Le dashboard RP expose désormais le site et la ventilation structurée existante.

Les filtres d’en-tête acceptent plusieurs valeurs sélectionnées ou saisies (Entrée).
Les valeurs d’une colonne se combinent en OU et les colonnes en ET. Les spécialités
sont affichées sans pourcentage dans le portefeuille ; la ventilation reste conservée
pour les calculs et dans la fiche étude.

Les tris d’en-tête sont cumulables : priorité selon l’ordre des clics, affichée
par un numéro et des pastilles supprimables. Chaque colonne suit le cycle croissant,
décroissant, sans tri. Les critères suivants départagent les égalités ; les valeurs
non estimées restent en dernier pour le critère de charge.
