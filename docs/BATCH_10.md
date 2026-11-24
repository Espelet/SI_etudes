# Batch 10 — Simulation par site et diagnostic capacitaire central

## Périmètre actuel

La dernière décision utilisateur remplace les scénarios centraux enregistrés par
une simulation consultative d’accueil d’une étude par site. L’outil compare les
capacités par spécialité pour préparer une discussion. Il ne crée pas d’étude,
ne sauvegarde pas de scénario, ne propose aucune action de transfert et ne modifie
ni affectation, ni priorité, ni capacité. Aucun mécanisme d’application au plan réel
n’est conservé. Le batch 08 reste sauté ; le batch 11 n’est pas commencé.

## Onglet Simulation par site

ADMIN et PILOTE_CENTRAL saisissent un besoin sans étude préalablement créée :

- parc et priorité de l’étude ; priorité du parc affichée depuis le référentiel ;
- nature de l’étude, si connue ;
- charge estimée ;
- deux spécialités distinctes avec pourcentages totalisant exactement 100 % ;
- date de début, date souhaitée et date planifiée facultative.

La simulation compare tous les sites actifs. Elle démarre au premier jour ouvré
à partir d’aujourd’hui ou de la date de début, jusqu’à la date planifiée (à défaut,
la date souhaitée). Une fenêtre sans jour ouvré futur ou de plus de cinq ans est
refusée. Une date planifiée dépassant la date souhaitée est signalée.

Le reste des études du portefeuille est réparti uniformément sur les jours ouvrés
entre leur début de projection et leur échéance planifiée. La charge du besoin
simulé suit la même méthode, ventilée par spécialité. Les capacités résultent des
plafonds journaliers, taux mensuels et pourcentages de spécialité des personnes
actives ; les mois non renseignés restent à 100 %, du lundi au vendredi.

Pour chaque site sont affichés : charge ajoutée, dépassement mensuel supplémentaire et
détails avant/après par spécialité sur les mois concernés, jusqu’à leur fin. Le classement
privilégie les sites disposant de capacité dans les spécialités demandées, puis
le plus faible dépassement supplémentaire, puis le moins de données incertaines.
Les priorités contextualisent la discussion ; elles ne réordonnent pas le plan.
Le parc et la nature ne réservent aucune capacité dédiée.

La disponibilité est agrégée au niveau du site : elle ne garantit pas qu’un RP
précis possède à lui seul les spécialités et disponibilités nécessaires. Les études
non estimées ou non ventilées produisent un avertissement. Une étude sans spécialité
rend également la comparaison de son site incertaine. La simulation ne transforme
pas ces données manquantes en une disponibilité certaine. Tout changement du besoin
masque l’ancien résultat jusqu’au prochain calcul.

API : POST /api/v1/planning/central/site-preview, permission steering.central,
contrôlée avant l’accès aux données. Aucun endpoint de sauvegarde ou d’application.

## Plan de charges central : dépassements par site et spécialité

Le plan couvre aujourd’hui jusqu’à la fin du mois de la dernière échéance du portefeuille autorisé.
Les filtres existants restent utilisables : site, spécialité, parc, nature, etc.
Les agrégations site/parc et site/nature sont conservées.

Un tableau site × spécialité × mois présente :

- charge et capacité en heures ;
- dépassement capacitaire mensuel en heures ;
- diagnostic de dépassement ou de données à qualifier ;
- références des études contributrices pour préparer les échanges.

Dépassement mensuel = max(0, charge totale du mois − capacité totale du mois).
Les variations au sein du même mois se compensent ; aucune alerte journalière n’est
produite. Une capacité d’un autre mois, d’une autre spécialité ou d’un autre site ne
compense pas le dépassement. Les lignes sont triées par dépassement décroissant,
puis mois, site et spécialité. Les filtres parc/nature restreignent la charge observée,
pas une capacité dédiée. Aucun outil de transfert n’est ajouté.

La méthode est une projection uniforme, pas une optimisation d’ordonnancement.
Les personnes peuvent répartir leur activité différemment en pratique. Une étude
historique multispécialité non ventilée conserve sa charge associée à chaque
spécialité et un diagnostic incertain ; ces lignes ne sont pas additionnables.

## Nature et ventilation des études conservées

La migration 0019 conserve les six natures principales : RAC, ETO, Ingénierie de
production, Innovation/MCO-T, Innovation/Hors MCO-T, Expertise technique. Les études
historiques non classées restent À qualifier. Le classement est historisé via
PATCH /studies/{id}/nature avec studies.manage et contrôle du périmètre.

La migration 0020 conserve skill_distribution et studies.distribute. Dans la fiche
étude, le chef de section édite la ventilation de sa section et le pilote local celle
de son site ; ADMIN peut la tester. Le pilote central consulte sans la modifier.
Deux spécialités distinctes actives et détenues par le RP, deux pourcentages entre
0 et 100, total exact 100 %. La ventilation 100/0 est possible. Une étude existante
reste non ventilée tant qu’elle n’est pas qualifiée, sans répartition arbitraire.

Heures par spécialité = max(0, reste à charge courant) × pourcentage / 100.
Les deux spécialités requises sont mises à jour atomiquement avec la ventilation,
et les changements sont historisés. Les pointages passés ne sont pas réinterprétés.
La ventilation est prise en compte une seule fois lorsque le filtre de spécialité
est actif. Le frontend affiche les résultats avec au plus quatre décimales.

## Retrait de l’ancienne mécanique et migration 0021

Suppression du domaine backend simulation, du modèle Scenario, des routes
/api/v1/simulation/*, de SimulationWorkspace et des actions de calcul/enregistrement/
application associées. La transaction différée de StudyService, devenue inutile,
est retirée. La navigation utilise /administration/simulation-sites.

La migration 0021 supprime central_scenarios et la permission simulation.central.
Les anciens scénarios enregistrés sont donc supprimés lors de son application.
Les études, capacités et priorités déjà modifiées restent dans leur état actuel ;
les traces d’audit restent conservées. Les migrations historiques sont maintenues
pour les installations existantes. Le downgrade recrée la structure vide, sans
restaurer les scénarios supprimés. Aucune nouvelle table ni dépendance applicative.

## Architecture et fichiers

capacity_analysis.py produit les budgets journaliers et diagnostics mensuels purs.
CentralService et SiteAssignmentService utilisent ReportingService et les repositories
existants. Les routers délèguent aux services sans requête SQLAlchemy.
CapacityMonths est partagé par ReportWorkspace et SiteAssignmentWorkspace.

Fichiers concernés : planning/capacity_analysis.py, site_assignment.py, central.py,
router.py ; registre des modèles et main ; StudyService et StudyForm ; migration 0021 ;
CapacityMonths, SiteAssignmentWorkspace, ReportWorkspace, navigation et routes ;
tests métier, interface, intégration et migrations. Les anciens fichiers de scénarios
et leurs tests spécifiques sont supprimés au profit des tests du nouveau parcours.

## Recette

1. Appliquer les migrations au démarrage du backend (`make up-dev-admin` en développement).
2. En profil PILOTE_CENTRAL, vérifier l’absence de Scénarios centraux et la présence
   de Simulation par site ; les outils locaux restent inaccessibles.
3. Renseigner un besoin 80/20 et comparer les sites. Vérifier les avertissements de
   capacité absente et les détails avant/après. Modifier une charge : recalcul requis.
4. Vérifier qu’aucune étude, affectation ou capacité n’a changé après plusieurs calculs.
5. Dans Plan de charges, consulter les dépassements par site/spécialité/mois et les
   études contributrices. Un pic ponctuel ne doit pas produire de dépassement si le total
   mensuel reste dans la capacité. Vérifier les filtres de site, parc, nature et spécialité.
6. Les profils locaux ne peuvent pas appeler site-preview ; les anciennes routes
   de scénarios retournent 404. Aucun bouton de transfert ni d’application n’existe.

## Vérifications exécutées

- 30 tests backend hors intégration, test_health.py et test_document_workflow.py : réussis.
- 32 tests frontend : réussis ; compilation TypeScript/Vite, lint et formatage validés.
- Ruff et mypy (123 fichiers) : réussis.
- SQL de montée jusqu’à 0021 et descente 0021:0020 : généré avec succès.
- Tests ajoutés : compensation des pics dans un même mois, ventilation 80/20,
  données non ventilées/sans spécialité, absence de capacité, classement des sites,
  absence d’écriture, droits et navigation. Test d’intégration de non-écriture et
  retrait des routes, plus parcours Playwright, fournis pour la recette Docker.

Limites de vérification : Docker inaccessible depuis cet environnement, donc migration
réelle, tests PostgreSQL et exécution navigateur non vérifiés. La collecte de la suite
backend complète est bloquée par libgobject manquante pour le rendu PDF ; les tests
métier ci-dessus s’exécutent sans cette dépendance documentaire. La génération SQL
ne remplace pas l’exécution réelle des migrations.


## Précision mensuelle des plans

Les plans locaux et centraux publient désormais une chronologie par mois (`timeline.month`),
et le central indique un nombre de mois en surcharge (`overloaded_months`). Les colonnes
et compteurs de jours en dépassement sont retirés. Les jours ouvrés et plafonds horaires
restent des éléments internes de calcul de la capacité, pas un engagement d’ordonnancement.
Le mois courant commence aujourd’hui ; les mois futurs couvrent le mois entier.

La simulation par site compare elle aussi les mois concernés dans leur ensemble,
en intégrant le portefeuille sur ces mois, y compris hors des dates exactes du besoin.
La répartition de la charge entre mois utilise toujours les dates des études et les
jours ouvrés, mais le diagnostic compare uniquement les totaux mensuels.
Aucune migration supplémentaire n’est nécessaire.
