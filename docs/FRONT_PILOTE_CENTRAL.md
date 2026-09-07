# Frontend du pilote central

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
