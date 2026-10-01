# Contrats communs du frontend — correction DSFR n°1

Le socle de composants est implémenté dans
[`frontend/src/design-system/components`](../../frontend/src/design-system/components/index.ts).
Il constitue la correction n°1 de l’[audit](AUDIT_DSFR.md), avec adoption dans les
composants métier partagés et tests de comportement. Ce n’est pas la migration
intégrale de tous les widgets recensés dans l’audit.

## Architecture et règle de réutilisation

Les composants produisent le balisage et les classes du DSFR 1.15.3 déjà embarqué.
Aucune dépendance, ressource distante ni moteur JavaScript DSFR n’est ajouté.
React possède l’état, les événements et les relations d’accessibilité. Les données,
les appels API, les calculs et les droits restent dans les modules existants.

Pour une fonction déjà couverte par ces contrats, importer le composant partagé
au lieu de recréer un champ, un bouton ou un tableau différent pour chaque profil.
Le profil configure les libellés, colonnes, options et actions ; il ne choisit pas
un système graphique. Les types publics sont exportés par `components/index.ts`.

MUI reste utilisé pour la disposition, les composants non encore migrés et deux
mécanismes d’interaction : `Modal` fournit le portail, le confinement/restitution du
focus et le verrouillage du défilement ; `Popover` reste le support des menus de
filtre complexes. Il ne faut pas activer un second moteur manipulant ces éléments.
Le fond de la nouvelle modale provient du DSFR ; le backdrop technique MUI reste
transparent pour éviter de cumuler deux assombrissements.

## Contrats et variantes

| Contrat | Paramètres et comportement | Règles d’emploi |
|---|---|---|
| `Button` | Attributs natifs, `priority` primaire/secondaire/tertiaire/tertiaire sans contour, `size` sm/md/lg, `busy` | Type `button` par défaut ; `submit` explicite pour soumettre. `busy` désactive les clics et expose l’état occupé. Pour naviguer, garder un lien. |
| `Input` | `label`, `hint`, `error`, `success`, attributs natifs (type, bornes, pas, longueur, requis, désactivé, lecture seule…) | Texte, nombre, date et mois ; ne contient aucune règle métier. Les dates suivent les conventions du navigateur de l’utilisateur. |
| `Textarea` | Même contrat de libellé/aide/messages, avec attributs natifs de zone multiligne | Saisie des descriptions et commentaires ; pas de faux champ monoligne étiré. |
| `Select` | Choix unique natif, options HTML, contrat de champ commun, `placeholder` | Une valeur vide explicite par défaut ; si requis, cette option ne valide pas le champ. `placeholder={null}` si la liste contient déjà son option vide ou si toutes les valeurs sont des choix métier valides. Pas de sélection multiple. |
| `Badge` | `label`, `tone` neutral/info/success/warning/error/new, `small` | État informatif uniquement ; aucun clic, aucune suppression. Un nombre de résultats seul reste du texte. |
| `Tag` | Union typée : `label` statique ; `selectable` avec `selected`/`onSelect` ; `removable` avec `onRemove` | Les variantes interactives sont des boutons natifs. Sélection annoncée par `aria-pressed` ; suppression nommée avec la valeur du filtre. Ne pas utiliser pour un statut d’étude. |
| `Message` | `severity`, titre facultatif, contenu textuel, `announce` | Erreur annoncée comme alerte, autres retours comme statut ; `announce={false}` pour une explication statique. Contenu phrastique, pas de tableau/formulaire imbriqué dans le paragraphe. |
| `Table` | `caption` obligatoire, `compact`, `fixedHeader`, `maxHeight`, contenu HTML sémantique | Fournit l’enveloppe DSFR et une région défilable nommée, accessible au clavier. Le consommateur fournit `thead`/`tbody`/`tfoot`, en-têtes, cellules, états de tri et actions. Pas de logique de filtre/pagination dans le composant. |
| `Modal` | `open`, `onClose`, `title` obligatoire, `children`, `footer`, taille sm/md/lg, `closeDisabled` | Fermeture visible et Échap ; focus dans la fenêtre puis restitué. `closeDisabled` bloque fermeture et clic de fond durant une opération. Le déclencheur doit rester monté pour pouvoir reprendre le focus. |
| `Tabs<T>` | `label`, `value`, `onChange`, liste typée `{ value, label }`, `children` | Onglets contrôlés : flèches/Home/End déplacent le focus ; Entrée/Espace activent le bouton. Un panneau actif nommé conserve la même instance de contenu ; le parent fait varier ses données avec `value`. |

Les identifiants des champs, modales, tableaux et onglets viennent de `useId`.
Un champ peut aussi recevoir un `id` explicite unique. Aide et message sont reliés
par `aria-describedby` ; le nom accessible reste le libellé, sans y répéter l’aide.
La mention de champ obligatoire est visible, l’attribut natif `required` est conservé.
Le message d’erreur prévaut sur le message de succès. Les erreurs du backend
restent transmises par les composants métier : le socle ne prétend pas les calculer.

Le panneau d’onglets partagé reste monté lors d’un changement de vue. Son
`aria-labelledby` désigne le bouton sélectionné et les boutons ciblent ce panneau
par `aria-controls`. Cela évite de perdre les filtres ou de monter simultanément
plusieurs vues effectuant chacune leurs requêtes. `value` doit appartenir à la
liste ; les valeurs doivent être uniques et les onglets non vides.

## Exemples d’utilisation

```tsx
import { Button, Input, Select, Message } from '../design-system/components';

<Input
  label="Charge estimée (h)"
  hint="Renseignez des heures décimales."
  type="number"
  min={0}
  step="0.01"
  required
  value={hours}
  onChange={(event) => setHours(event.target.value)}
  error={hoursError}
/>
<Select label="Nature de l’étude" required value={nature}
  onChange={(event) => setNature(event.target.value)}>
  {natures.map((item) => <option key={item} value={item}>{item}</option>)}
</Select>
{save.error && <Message severity="error">{save.error.message}</Message>}
<Button type="submit" priority="primary" busy={save.isPending}>Enregistrer</Button>
```

```tsx
<Tabs label="Pilotage" value={view} onChange={setView} items={[
  { value: 'overview', label: 'Portefeuille' },
  { value: 'plan', label: 'Plan de charges' },
]}>
  <ReportContent mode={view} />
</Tabs>
```

## Composants métier migrés dans cette correction

| Composant métier | Adoption et profils concernés |
|---|---|
| `StudyForm`, `DemandFields` | Champs simples, listes uniques, description, boutons et messages ; création interne/Client et aide à l’affectation utilisant le même formulaire de besoin |
| `StudyDistribution` | Deux sélecteurs de spécialités, pourcentages, enregistrement et messages ; fiche d’étude selon les permissions existantes |
| `DateFilterFields`, `MonthWindow` | Filtres temporels et mois affichés avec les mêmes champs natifs ; portefeuilles, revue et plan de charges |
| `StudyList` | Tableau DSFR, légende, boutons, badges de statut/écart, tags de filtres et tris ; toutes les configurations internes, Client, Super Client et revue |
| `PlanFilters` | Tags supprimables du plan partagés avec le portefeuille ; les listes de filtres existantes ne sont pas toutes migrées |
| `FilterMenu` | Bouton commun, relation au panneau et description de l’état actif/tri ; le panneau conserve le mécanisme MUI existant |
| `DataTable` | Tableau partagé avec légende obligatoire pour les utilisateurs, référentiels et journal d’audit ; pagination inchangée |
| `ReportWorkspace` | Onglets du pilotage central ; conservation de l’état de `ReportContent`, notamment la fenêtre mensuelle |
| `AuditPage` | Modale de consultation commune ; définitions des colonnes stabilisées pour préserver le bouton déclencheur et le retour de focus |
| `ActivityHistory` | Modale de correction de pointage ; blocage de la fermeture pendant la sauvegarde |

Les configurations métier de `studyViews/config.ts`, les filtres et tris cumulés,
la sélection de revue, les colonnes par profil, les payloads et les permissions
ne changent pas. Les tests de création et de filtres utilisent désormais la
sélection native du navigateur lorsque le contrôle migré est un `select`.

## Vérification et limites

Tests de contrat : libellés/aides/erreurs, contraintes natives et soumission,
identifiants distincts, bouton sans soumission implicite, action occupée,
badge/tag, messages, tableau nommé et actions, onglets clavier, conservation
d’état, ouverture/fermeture/restitution du focus et fermeture bloquée en sauvegarde.

Le parcours `e2e/dsfr-contracts.spec.ts` vérifie ces relations dans Chromium,
notamment le focus piégé puis restitué dans le journal d’audit, les champs de
création Client, les onglets et la conservation de la fenêtre mensuelle.
Les parcours existants couvrent les consommateurs métier et le mobile.

La recette Super Client suppose cinq organismes fictifs **avec des études**.
Dans une base de test isolée déjà initialisée, la commande
`python -m app.seed_clients --subject central-test --attach-existing` prépare
cette répartition. Cette commande de recette n’a pas été appliquée au jeu de
travail de l’utilisateur. Les conteneurs de test utilisent une base éphémère.

Les autres onglets/modales/tableaux, les sélections multiples, la pagination,
la navigation, les graphiques, les contenus légaux et l’indicateur de cycle de vie
restent dans les corrections suivantes de l’audit. Le socle est réutilisable,
mais cette livraison ne déclare pas tous les écrans conformes au DSFR/RGAA.
Aucune migration, modification backend ou modification de données de travail.

## Résultats de recette

- **92 tests frontend réussis**, dont 11 nouveaux tests des contrats communs.
- **8 parcours Chromium réussis** : administration, dépôt Client et orientation
  centrale, contrats DSFR, enveloppe/mobile/hors CDN, filtres et fenêtre mensuelle,
  pointage RP, simulation par site, Super Client et revue.
- Lint, typage strict et compilation de production réussis ; formatage des
  fichiers modifiés et liens documentaires vérifiés.
- Le build Vite conserve son avertissement de bundle JavaScript supérieur à
  500 ko. Le test unitaire d’export historique émet encore le message jsdom
  relatif à la navigation non implémentée ; son assertion passe, et le vrai
  téléchargement CSV est vérifié par Chromium.
- Pas de tests backend ni de migration à exécuter pour cette correction purement
  frontend ; les E2E ont utilisé le backend existant et une base séparée.

### Fichiers concernés

Nouveaux composants et tests dans `frontend/src/design-system/components/`,
compléments de disposition dans `design-system/dsfr.css`, intégrations dans les
fichiers listés au tableau des consommateurs ci-dessus. `ReferencePage` et
`UserPage` fournissent les légendes au tableau d’administration commun.

Tests adaptés : `AssignmentWorkspace.test.tsx`, `ClientWorkspace.test.tsx`,
`StudyList.test.tsx`, `review/SuperClientReview.test.tsx`,
`e2e/client.spec.ts`, `e2e/portfolio-filters.spec.ts` ; nouveau parcours
`e2e/dsfr-contracts.spec.ts`.

Documentation mise à jour : présent contrat, `AUDIT_DSFR.md`, `DESIGN_SYSTEM.md`,
`ARCHITECTURE.md`, `ROADMAP.md`, `adr/0011-dsfr.md` et le README racine.
L’inventaire initial n’est pas réécrit : il reste le point de comparaison avant
corrections. Aucun changement de dépendance ni de configuration de production.

## Sources de conception

- [Champ de saisie — structure, aide et messages](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/champ-de-saisie/code-du-champ-de-saisie)
- [Liste déroulante](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/liste-deroulante)
- [Bouton](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/bouton)
- [Badge](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/badge) et [tag](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tag)
- [Alerte](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/alerte)
- [Tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau)
- [Onglet — code et interactions](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/onglet/code-de-l-onglet)
- [Modale — accessibilité](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/modale/accessibilite-de-la-modale)

## Extension — correction n°2

La correction n°2 complète les relations sémantiques recensées dans l’audit :

- toutes les déclarations de tableaux de données disposent d’une légende `caption`,
  y compris la heatmap, les simulations, le pointage, les capacités et l’impression ;
- les onglets Super Client et simulation réutilisent `Tabs`, comme le pilotage ;
  les panneaux RP déjà associés conservent leur montage et leurs protections de
  saisie, avec des identifiants propres à chaque instance et un accès par tabulation ;
- les filtres partagés annoncent en texte le filtre actif, le sens et le rang du tri,
  via `aria-describedby`, et conservent leur liaison au panneau, Échap et retour du focus ;
- `Checkbox` utilise `fr-checkbox-group`, un input natif et un label associé.
  Il accepte `label`, `hint`, `ref` et les attributs natifs. Les valeurs « Actif » et
  « Compte actif » restent locales au formulaire jusqu’à « Enregistrer » ;
- `CapacityMonths` emploie `var(--text-default-error)` dans son style natif, au lieu
  de la chaîne MUI invalide `error.main`. Le diagnostic textuel est conservé.

Les tableaux MUI restants ne sont pas déclarés intégralement migrés au modèle
visuel DSFR. Les palettes graphiques, la pagination, les compositions de modales
et la navigation restent dans les corrections suivantes. Les onglets déjà liés
RP et validation centrale ne sont pas réorganisés à cette étape.

La recette associe un contrôle AST de toutes les déclarations de tableaux,
des tests DOM des légendes, filtres et champs, et des parcours Chromium pour le
clavier, l’enregistrement différé et la conservation des sélections de simulation.
Les nouveaux tests sont dans `admin/dsfr-audit.test.tsx`, le test des contrats,
`SimulationResults.test.tsx` et `e2e/dsfr-contracts.spec.ts`.

## Extension — correction n°3

### Navigation

`NavigationItem.group` permet de regrouper des destinations déjà filtrées par
les permissions. `WorkspaceNavigation` conserve les liens et routes existants,
avec un bouton `fr-nav__btn` associé à une liste `fr-menu` de sous-liens. Un seul
sous-menu est ouvert ; Échap rend le focus à son bouton, la sortie du groupe au
clavier le ferme, et une destination referme la navigation mobile. Le groupe
courant et la destination active sont identifiables séparément.

ADMIN dispose de huit entrées principales. « Organisation du travail » regroupe
plan de charges, contrôle hebdomadaire, équipe/capacités et aide à l’affectation.
Le même regroupement s’applique aux fonctions locales autorisées : au maximum
six entrées, même avec les accès RP, équipe et exports cumulés. Les destinations
centrales, Client, Super Client et RP restent inchangées. Aucun droit supplémentaire
n’est induit par un groupe. La navigation reste une composition React locale ;
le repositionnement complet du compte dans l’en-tête n’est pas réalisé ici.

### Pagination

`Pagination` reçoit `label`, `count`, `page` (index zéro), `pageSize`, `onPage`
et `resultsId`. Le contrôle de taille facultatif utilise `pageSizeOptions` et
`onPageSize`. `Table.resultsId` identifie la région des résultats vers laquelle
le focus et le défilement reviennent après un changement de page.

Les numéros visibles sont limités à sept, avec ellipses, première et dernière
pages toujours accessibles, `aria-current="page"`, commandes précédent/suivant
indisponibles aux bornes, et compteur annoncé. Les commandes sont des boutons :
elles changent l’état de la liste déjà chargée ou interrogent son API, sans créer
de fausses URL. Aucune navigation numérotée pour zéro ou une seule page.
Le choix 25/50/100 reste distinct dans le portefeuille ; l’administration conserve
50 éléments par page. Les filtres/tris continuent à précéder la pagination.

### Formulaire

Le faux indicateur d’étapes de `StudyForm` est supprimé. Une section « Après la
création de l’étude » explique validation centrale, affectation locale, proposition
RP et double validation. Le formulaire reste sur une seule page : aucun parcours
séquencé artificiel ni nouvelle étape de saisie n’est ajouté.

### Vérification

Tests dédiés : `design-system/navigation-pagination.test.tsx`, parcours DSFR mobile
et administration, adaptation du parcours documentaire au regroupement. Les tests
existants de portefeuille couvrent toujours pagination, filtres et tris cumulés.
Références : [navigation principale](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/navigation-principale),
[pagination](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/pagination).

## Extension — correction n°4

### Vues denses

`DetailView` est une vue de contenu pleine largeur, sans `role="dialog"`, fond
assombri ni confinement du focus. Elle reçoit `title`, `onClose`, `backLabel`,
`open`, `className` et `children`. Elle compose un titre `h1`, un bouton de retour
DSFR et une région `main` nommée. Le titre reçoit le focus à l’ouverture.

La vue source reste montée : filtres, tris, page et sélection ne sont pas perdus.
Elle est masquée avec `hidden` et un attribut de composition, donc absente de la
navigation clavier et de l’arbre accessible. Le retour restaure son affichage,
sa position de défilement et le focus au déclencheur ; si celui-ci a disparu,
un contrôle ou la région des résultats sert de repli. Une consultation de second
niveau masque la vue précédente plutôt que de superposer deux dialogues.
Le portail conserve les contextes React et ne crée ni route ni URL partageable :
le retour s’effectue avec le bouton explicite de la vue, pas avec un historique
navigateur supplémentaire. Une fenêtre courte peut encore être ouverte depuis
cette vue, notamment un filtre.

Consommateurs : fiches Client/Super Client, RP et pilotage ; détail mensuel de la
heatmap et sa fiche étude ; détail mensuel des études concurrentes de simulation ;
revue Super Client et fiche de revue. Les formulaires et leurs permissions ne
changent pas. Les erreurs et chargements apparaissent dans la même vue avec le
bouton de retour toujours disponible.

### Informations essentielles visibles

Les historiques de replanification et de propositions/décisions sont des sections
avec titres, et non des accordéons. Les conséquences des déplacements et les
tableaux mensuels avant/après simulation sont également directement visibles.
Les replis natifs restant sur des pages concernent des informations secondaires ;
aucun accordéon MUI ne subsiste dans les fiches ou la simulation.

### Revue et impression

La revue est une vue dédiée, sa fiche un second niveau. La sélection, les filtres,
les options d’impression et la date de génération restent conservés. Les styles
A4 ne dépendent plus d’un conteneur `Dialog` MUI. Le contenu imprimé, la sélection
complète ou filtrée et les annexes restent identiques. L’impression est vérifiée
par génération d’un PDF Chromium, en complément des tests de contenu.

### Périmètre et limites

Les fenêtres courtes d’administration, d’audit, de pointage et de confirmation
restent des modales. L’éditeur documentaire n’est pas refondu ici. Les palettes,
le pied de page et la recette RGAA exhaustive restent hors de cette correction.
Les vues locales de détail ne constituent pas une nouvelle gestion de brouillons
ou de navigation persistante : les règles d’enregistrement existantes demeurent.

Références : [modale](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/modale),
[accordéon](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/accordeon).

## Extension — correction n°5

### Contrat graphique commun

`design-system/charts/ChartFrame` compose une figure nommée, sa source, l’unité
(heures), la date de réception des données ou de demande de simulation, et un lien
qui mène le focus et le défilement au tableau alternatif. Une date absente est
annoncée comme indisponible, jamais inventée. `ChartLegend` partage les libellés
et repères de charge, avant/après, capacité et dépassement.

Les graphiques restent des compositions React/SVG locales. L’extension DSFR Chart
est une référence de contrat, **pas une dépendance intégrée** : les interactions
métier existantes et l’utilisation hors ligne sont conservées, sans CDN ni nouveau
moteur manipulant le DOM. Cette option, prévue dans R24 de l’audit, ne constitue
pas une déclaration de conformité à tous les composants de l’extension.

### Palette et contrastes

`charts/palette.ts` centralise des couleurs du DSFR 1.15.3, dans le thème clair
imposé par l’application. Les cinq couleurs de carte sont exclusivement des
valeurs officielles, sans interpolation HSL personnalisée :

| Taux | Token DSFR | Valeur |
|---|---|---|
| 0 à moins de 20 % | green-emeraude-950-100 | `#c3fad5` |
| 20 à moins de 40 % | green-emeraude-925-125 | `#9ef9be` |
| 40 à moins de 60 % | yellow-tournesol-950-100 | `#feecc2` |
| 60 à moins de 80 % | orange-terre-battue-925-125 | `#fddfd8` |
| 80 à 100 % et au-delà | red-marianne-850-200 | `#fcbfbf` |

Le gradient est donc **par paliers de 20 %**, sur 0–100 %. Ces paliers sont une
échelle visuelle, pas de nouveaux seuils métier. Le taux réel au-delà de 100 %,
les heures de dépassement et la fenêtre maximale de 18 mois sont conservés.
Zéro charge, capacité nulle, absence de donnée et incertitude ont des textes
distincts. Une donnée incertaine ne masque pas le taux ou le diagnostic de capacité.

Barres de charge : Bleu France `#000091` ; avant simulation : gris `#666666` ;
capacité : Terre battue `#755348` ; dépassement : Rouge Marianne `#c9191e`.
Les textes de carte utilisent `#161616`. La capacité est un trait discontinu avec
séparation blanche ; le dépassement de l’histogramme est hachuré. Les grilles
pâles sont décoratives, les valeurs et leurs tableaux ne dépendent pas d’elles.

Mesures WCAG par luminance relative sRGB : **11,50:1 minimum** pour le texte sur
les cinq fonds de carte, **4,92:1 minimum** pour les séries sur les fonds blanc
et sélectionné. Les tests imposent respectivement 4,5:1 et 3:1 et vérifient que
les tokens des paliers existent dans le paquet DSFR embarqué. Le contraste des
couleurs voisines de la carte n’est pas utilisé comme unique support de lecture :
chaque cellule conserve son taux, ses heures et son nom accessible complet.

### Histogramme et trajectoires

L’histogramme et son tableau utilisent la même série site/spécialité/mois. Les
mois absents interrompent la ligne ; l’alternative conserve ces absences. Les
trajectoires avant/après utilisent le même calendrier et la même échelle entre
sites. Les barres représentent désormais les **totaux avant/après** ; l’ajout
simulé et les reports sont détaillés séparément. Un état avant inconnu n’est
plus assimilé visuellement à zéro.

Chaque site possède un tableau : mois, avant, après, capacité, ajout, report reçu,
heures déplacées, dépassement et diagnostic. Les champs absents restent « — ».
Les filtres et la spécialité pilotent simultanément les barres et le tableau.
Le lien vers les valeurs est utilisable au clavier ; les boutons de mois ouvrent
les études concernées et le retour conserve le focus.

Les fichiers métier concernés sont `LoadHeatmap`, `CentralSummary`,
`ReportWorkspace`, `SimulationComparison`, `SimulationResults` et
`SiteAssignmentWorkspace`. Les calculs, plafonds, priorités et mutations backend
ne changent pas. Les tests ajoutés concernent la palette, les contrastes,
les alternatives et la concordance des séries, ainsi que l’exploration de
l’histogramme après coupure du réseau dans Chromium.

Références : [couleurs DSFR](https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/couleurs),
[DSFR Chart](https://gouvernementfr.github.io/dsfr-chart/).

## Ajustement utilisateur — panneaux et simulation

À la demande utilisateur, les fiches de portefeuille, les détails de heatmap et
les détails mensuels de simulation s’ouvrent de nouveau en panneau superposé de
largeur limitée, avec le contexte visible en arrière-plan. `DetailView` utilise
par défaut `presentation="panel"` : dialogue nommé, focus initial, confinement,
fermeture par Échap et restitution du focus assurés avec MUI. Les filtres et
sélections du contexte restent montés. La revue et sa fiche conservent explicitement
`presentation="page"` pour préserver leur parcours et l’impression.

Les conséquences des déplacements et le détail mensuel avant/après des cartes de
simulation sont rétablis en volets natifs `details`/`summary`, repliés au départ.
Les alertes et les indicateurs essentiels restent visibles. Ce choix utilisateur
remplace la généralisation des vues pleine page et des sections toujours ouvertes
décrite dans la correction n°4 ; il ne constitue pas une conformité DSFR globale.

Validation de cet ajustement : lint, typage et build frontend réussis ; 105 tests frontend et cinq parcours navigateur réussis (contrats DSFR, Client, carte de chaleur, simulation par site, revue Super Client). Le parcours Super Client a été relancé après répartition des fixtures de la base isolée entre les cinq organismes fictifs. Aucune donnée métier de l’application n’a été modifiée.
