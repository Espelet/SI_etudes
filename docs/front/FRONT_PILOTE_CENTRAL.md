# Frontend du pilote central

> Historique chronologique du POC : certaines propositions anciennes ci-dessous
> ont été remplacées par les corrections ultérieures. Pour le périmètre actuel
> et les étapes à valider en atelier, commencer par le
> [dossier de conception du pilote central](pilote-central/README.md).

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

## Filtres intégrés aux vues

La configuration et les règles actuelles des filtres remplacent les anciennes
barres de filtrage du portefeuille : voir [FRONT_FILTRES.md](FRONT_FILTRES.md).
Priorité/statut séparés, colonne Alertes retirée, critères temporels par année,
mois et bornes, commandes communes adaptées au profil. Le plan distingue échéance
des études et mois affichés, conformément à la décision utilisateur.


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
Voir [FRONT_FILTRES.md](FRONT_FILTRES.md).

## Fiche étude — organisation adaptative

Le titre générique « Fiche étude » n’est plus affiché ; il reste le nom accessible
du panneau. Le doublon référence/intitulé du panneau RP est supprimé. La fiche
commune conserve le titre réel, la référence, le statut, la priorité et la nature.
Les informations se répartissent selon la largeur disponible : calendrier, besoin
et charge dans une colonne ; affectation, spécialités et interlocuteurs dans
l’autre. Les colonnes se replient automatiquement sur écran étroit. L’historique
validé reste sous ces blocs, sans retirer les commentaires ni les indices.
Les actions de validation/replanification restent prioritaires, le transfert
central reste en bas. La projection externe réutilise cette présentation sans
exposer les données internes. Aucun contrat API ni règle métier ne change.

Validation de la présentation : lint, typage, compilation et 116 tests frontend
réussis ; contrôles de santé du frontend et de l’API réussis après redémarrage du
seul frontend. Aucun parcours navigateur supplémentaire ni contrôle visuel manuel
n’a été effectué dans cette intervention.

## Plan de charges — en-tête et exploration mensuelle

Période affichée, ordre des lignes (spécialité/site ou site/spécialité) et filtres
sont regroupés dans le même en-tête. Les filtres d’échéance restent indépendants
des mois affichés. Les paragraphes explicatifs du plan et du graphique sont retirés ;
les légendes, unités, états vides et alertes sont conservés. La provenance du
graphique reste accessible aux technologies d’assistance sans occuper l’écran.

Un clic sur une barre ou un mois de l’histogramme actualise les études du mois ;
un groupe de boutons natifs fournit le même accès clavier. Les études précèdent
le tableau récapitulatif mensuel. Un mois sans donnée reste consultable et affiche
son état vide, sans fermer le panneau.

Les index de cellules sont mémorisés selon données/période/tri ; le composant de
la grille est isolé du panneau. Le test confirme zéro nouveau calcul de couleur
des cellules à l’ouverture, au changement de mois et à la fermeture, tant que les
données sont inchangées. La recherche des références contributrices utilise un
ensemble plutôt que des recherches répétées dans une liste. Le formateur des mois
est partagé. Aucune mesure de gain de latence sur le jeu opérationnel n’est annoncée.

Recette : lint, typage/build et 118 tests frontend réussis. Parcours Chromium du
plan, des filtres, du graphique hors ligne et de la navigation clavier vérifiés
sur base isolée. La première passe de recette a rencontré une attente de formulaire
Client non chargé pendant les vérifications concurrentes ; le rejeu réussit.
L’attente du texte « Fenêtre affichée » a été remplacée par le contrôle des champs,
puisque ce texte a été retiré à la demande utilisateur.

## Onglet Indicateur

Les dix indicateurs validés sont intégrés au troisième onglet du pilotage central.
L’état du portefeuille est exprimé en pourcentage du portefeuille filtré, avec
les effectifs associés et accès aux études. Définitions et limites :
[INDICATEURS_CENTRAUX.md](INDICATEURS_CENTRAUX.md).


### Indicateurs graphiques et filtres à choix multiples

Les indicateurs présentent des répartitions et comparaisons graphiques, avec
accès aux études au clic et tableaux détaillés repliables. Les filtres catégoriels
du plan de charges et des indicateurs acceptent plusieurs choix simultanés.
Voir [les calculs et règles de sélection](INDICATEURS_CENTRAUX.md).
