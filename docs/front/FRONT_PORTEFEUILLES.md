# Portefeuilles et filtres communs

> Historique des premières versions. Les règles plus récentes des menus,
> colonnes et filtres sont dans [FRONT_FILTRES](FRONT_FILTRES.md) ; le parcours
> central actuel est synthétisé dans son [dossier de conception](pilote-central/README.md).

Le portefeuille central, les listes locales et le portefeuille personnel RP/chef
de section utilisent désormais StudyList : référence et intitulé cliquables, parc,
priorité/statut, échéance, reste à charge et consommé/prévu, responsable/site/section
quand ces informations sont disponibles, alertes explicites. En l’absence de date
planifiée, la date souhaitée est affichée comme telle. Aucun avancement technique
n’est déduit du ratio d’heures consommées.

Pagination 25/50/100 lignes, en-tête fixe et défilement horizontal sur petit écran.
Les compteurs portent sur les résultats filtrés, pas seulement la page affichée.
Un clic ouvre la fiche dans un panneau latéral, avec les droits d’édition existants.
L’action Pointer reste accessible aux RP ; le plan central reste sans liste d’études.

Les filtres de pilotage affichent directement recherche, site, section, responsable,
parc, statut, priorité et spécialité, ainsi que le tri et son sens. Les filtres
secondaires restent dans Filtres avancés. Les raccourcis En retard / À replanifier
se combinent aux autres critères. Les filtres actifs sont retirables individuellement
et une action réinitialise filtres et tri. Les sections et personnes proposées sont
restreintes au site/section sélectionné à partir des options déjà autorisées par
le backend ; changer de site efface section/RP, changer de section efface RP.

Le portefeuille personnel propose recherche, parc, statut, priorité, alertes et
tri ascendant/descendant. Les valeurs non renseignées sont classées après les valeurs
connues. Les listes de choix proviennent du seul portefeuille personnel. Aucune
nouvelle permission ni nouvelle API, aucun changement de calcul métier.

## Propositions pour la simulation par site

1. Regrouper la saisie en trois blocs compacts : besoin automobile, répartition des
   spécialités, calendrier. Afficher les heures ventilées sous chaque spécialité
   (ex. 200 h × 80 % = 160 h), avec un récapitulatif fixe du besoin.
2. Présenter les résultats en tableau comparatif compact : site, marge avant,
   dépassement ajouté, premier mois en tension, spécialités sans capacité et fiabilité.
   Les indicateurs restent explicitement définis ; absence de surcharge supplémentaire
   ne doit pas être confondue avec disponibilité certaine.
3. Sélectionner deux ou trois sites pour afficher côte à côte leurs courbes mensuelles
   avant/après, avec les mêmes échelles. Filtre de spécialité commun aux graphiques.
4. Au clic sur une alerte, ouvrir directement le mois et la spécialité concernés.
   Garder les explications métier dans un volet « Comprendre ce résultat ».
5. Pendant l’ajustement du besoin, conserver le résultat précédent grisé et marqué
   « À recalculer », avec un bouton Recalculer bien visible. Une réponse ancienne
   ne doit jamais apparaître comme correspondant aux nouveaux paramètres.

Recommandation : commencer par les heures ventilées et la comparaison de deux sites.
Les recommandations approuvées sont désormais intégrées : heures ventilées par
spécialité, sélection de deux ou trois sites avec histogrammes mensuels côte à
côte et filtre de spécialité commun, alertes ouvrant le détail du mois concerné.
Les graphiques partagent calendrier et échelle ; les données absentes restent
signalées comme telles. Aucun transfert de charge n’est introduit.
Le maintien des résultats périmés et le récapitulatif fixe restent des propositions.

## Vérification

La fiche étude utilise une présentation commune aux portefeuilles : affectation,
véhicule, charge estimée/consommée/restante, repères calendaires, ventilation du
reste à charge par spécialité, description, contacts et financement. Les alertes
signalent estimation dépassée et fin planifiée au-delà de la date souhaitée.
Les dates de création/modification sont affichées lorsqu’elles sont fournies.
Les libellés d’affectation restent limités aux données exposées par chaque API ;
aucun accès documentaire ni nouvelle permission n’est ajouté.
Recette : ouvrir la fiche depuis chaque portefeuille, vérifier les cas sans
estimation, la ventilation et le maintien du pointage et des actions autorisées.

Tests de pagination et sélection de fiche, filtres personnels, périmètres locaux,
séparation synthèse/portefeuille central ; lint, typage et build frontend. Recette :
filtrer successivement site/section/RP, retirer une sélection, changer le site puis
réinitialiser ; consulter une page de résultats, ouvrir/fermer une fiche et vérifier
que les critères restent présents. Contrôler les alertes et les dates non planifiées.
