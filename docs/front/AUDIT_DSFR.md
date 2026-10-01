# Audit des composants frontend — DSFR

État du code examiné le **26 septembre 2026**, incluant les modifications non encore commitées. Référence locale : `d21d300` et arbre de travail. DSFR installé : **1.15.3** ; documentation officielle consultée : **version courante 1.15**.

**Le frontend n’est pas intégralement conforme au DSFR.** L’enveloppe utilise des ressources et des classes officielles ; les widgets métier restent majoritairement des composants MUI adaptés par un thème. Cette adaptation ne suffit pas à valider leurs structures, interactions et usages. Certains écarts sont établis dans le code ; d’autres exigent une recette du DOM rendu, du clavier et des contrastes.

Ce document réalise l’inventaire et l’analyse demandés. Il ne modifie ni les interfaces métier, ni les permissions, ni les données. Il ne constitue pas une déclaration de conformité RGAA.

## 1. Inventaire avant comparaison

L’[inventaire exhaustif des fichiers et primitives](audit-dsfr/INVENTAIRE.md) est le point d’entrée : chaque fichier est rattaché aux règles numérotées ci-dessous. Deux exports donnent **chaque occurrence JSX avec son fichier, sa ligne, son origine et ses attributs** : [CSV](audit-dsfr/inventaire-jsx.csv), [JSON](audit-dsfr/inventaire-jsx.json).

| Mesure du code actuel | Résultat |
|---|---:|
| Fichiers TSX hors tests | 53 |
| Occurrences JSX ouvrantes ou autofermantes | 1 528 |
| Occurrences importées de `@mui/material` | 1 236 |
| Déclarations de tableaux MUI / HTML natifs | 12 / 3 |
| Déclarations `Tabs` / `Dialog` / `Drawer` MUI | 5 / 12 / 5 |
| Déclarations `TextField` / `Button` MUI | 95 / 116 |

Ces nombres ne représentent ni le nombre d’éléments affichés simultanément, ni un taux de conformité. Une déclaration dans une boucle produit plusieurs éléments. Un composant peut être utilisé dans plusieurs profils ; les propriétés `component`, les contrôles générés par MUI et les conditions d’affichage nécessitent aussi une lecture manuelle.

### Périmètre historique et fonctionnel

L’historique Git disponible couvre sept commits, du socle initial au POC. Les évolutions Client, Super Client, filtres communs et DSFR comprennent encore des fichiers non commités. L’inventaire couvre les composants actuellement conservés de toutes ces étapes : administration, études, pointages, pilotage, capacités, affectation, documents, exports, simulation, portails externes et revue.

Aucun ancien chemin TSX hors tests présent dans cet historique n’est absent de l’arbre actuel. Cela ne signifie pas que toutes les anciennes variantes de widgets subsistent : les contrôles supprimés à la demande métier ne sont pas réintroduits. `ActiveFilters.tsx`, conservé mais sans consommateur trouvé, est signalé séparément. La date du premier commit d’un fichier ne date pas toutes ses fonctionnalités.

Les écrans du fournisseur d’identité Keycloak, les fichiers DOCX/PDF produits par le backend et les composants futurs non développés ne font pas partie du frontend React audité. L’impression HTML de la revue, elle, est incluse.

## 2. Lecture de la matrice

- **Officiel, partiel** : ressources ou structure DSFR identifiées ; cela ne valide pas tous les états.
- **Écart établi** : différence vérifiable entre le code et une règle d’usage ou de structure.
- **À vérifier** : résultat nécessitant l’exécution de la variante concernée.
- **Composition métier** : assemblage de composants ; aucun équivalent DSFR unique ne couvre la fonction.
- **Bêta** : référence de conception officielle, sans code prêt à intégrer sur la page consultée.

Les « règles DSFR » résument les sources liées. Les « applications au SI » et les critères de recette sont des recommandations de cet audit, pas des prescriptions métier inventées par le DSFR. Les pages du fournisseur font autorité pour les variantes et détails complets.

| ID | Élément du SI | Équivalent / référence DSFR | État principal |
|---|---|---|---|
| [R01](#r01) | Police, couleurs, titres, espacements, symboles | Fondamentaux | Partiel ; couleurs personnalisées |
| [R02](#r02) | En-tête et identité | En-tête, bloc marque | Officiel, partiel |
| [R03](#r03) | Accès direct au contenu | Liens d’évitement | Structure officielle présente |
| [R04](#r04) | Pied de page | Pied de page | Incomplet |
| [R05](#r05) | Navigation des profils | Navigation principale | Écarts établis |
| [R06](#r06) | Actions et liens | Bouton, lien | MUI adapté |
| [R07](#r07) | Formulaires et champs textuels | Formulaire, champ de saisie | MUI adapté |
| [R08](#r08) | Heures, pourcentages, dates et mois | Champ de saisie + formulaire | Composition métier |
| [R09](#r09) | Sélection d’une valeur | Liste déroulante | MUI non natif |
| [R10](#r10) | Sélections multiples, autocomplétion | Liste déroulante riche, cases à cocher | Bêta / composition |
| [R11](#r11) | Cases et activation de comptes/référentiels | Case à cocher, interrupteur | Mauvais usage des interrupteurs |
| [R12](#r12) | Menus de filtre/tri des colonnes et du plan | Bouton + formulaire + modale/panneau | Composition ; associations à compléter |
| [R13](#r13) | Tableaux en lecture | Tableau | Légendes absentes |
| [R14](#r14) | Grille hebdomadaire de pointage | Tableau + champs de saisie | Composition métier |
| [R15](#r15) | Pagination | Pagination | Variante MUI différente |
| [R16](#r16) | Onglets internes | Onglet | Panneaux inégalement reliés |
| [R17](#r17) | Sections dépliables | Accordéon | Variantes multiples ; usages à revoir |
| [R18](#r18) | Fenêtres, fiches latérales, confirmations | Modale | MUI ; contenus parfois complexes |
| [R19](#r19) | Statuts, filtres actifs, catégories | Badge, tag | Composant `Chip` polyvalent |
| [R20](#r20) | Erreurs, avertissements, attente, vide | Alerte ; traitement spécifique de l’attente | Partiel |
| [R21](#r21) | Étapes et historiques de validation | Indicateur d’étapes ; liste structurée | Usage du stepper à revoir |
| [R22](#r22) | Encadrés, compteurs, jauges métier | Mise en avant ; carte/tuile selon l’usage | Composition métier |
| [R23](#r23) | Carte de chaleur mensuelle | Tableau + fondamentaux ; extension graphique | Palette non DSFR |
| [R24](#r24) | Histogramme charge/capacité | Extension officielle DSFR Chart | SVG spécifique |
| [R25](#r25) | Comparaisons et trajectoires simulées | DSFR Chart + tableau + alertes | Composition métier |
| [R26](#r26) | Revue Super Client et impression | Assemblage des composants précédents | Composition métier |
| [R27](#r27) | Rédaction documentaire | Formulaire, champs, tableaux, modales | Composition métier |
| [R28](#r28) | Exports et téléchargements | Bouton ou lien de téléchargement | À harmoniser selon l’action |
| [R29](#r29) | Recherche contextuelle | Barre de recherche / champ de filtre | Usage à distinguer |
| [R30](#r30) | Connexion, profil courant, mode test | Bouton, liste, alerte ; en-tête connectée | Composition ; référence bêta |

## 3. Règles détaillées et application au code

<a id="r01"></a>
### R01 — Fondamentaux et composants de mise en page

**Références :** [typographie](https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/typographie), [couleurs](https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/couleurs), [icônes](https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/icone).

**Règles DSFR :** privilégier Marianne, avec Arial en substitution ; distinguer niveau sémantique du titre et taille visuelle ; un titre principal par page. Utiliser la palette officielle selon la fonction de la couleur, de préférence ses tokens de décision. Les illustrations et symboles ne remplacent pas les libellés nécessaires à la compréhension.

**Constat :** [theme.ts](../../frontend/src/app/theme.ts) centralise Marianne et des valeurs de palette, mais ne transforme pas MUI en composants DSFR. `Typography`, `Stack`, `Box`, `Container`, `Paper`, `CssBaseline` sont des primitives de mise en page. Des `h5`/`h6` par défaut sous un `h1` demandent une vérification de hiérarchie. Le gradient HSL de la carte de chaleur est personnalisé. Dans [CapacityMonths.tsx](../../frontend/src/admin/CapacityMonths.tsx), `style.color = 'error.main'` sur un `td` natif n’est pas une couleur CSS valide : la coloration attendue du dépassement ne fonctionne pas.

**Application au SI :** employer les tokens CSS DSFR dans les éléments natifs, conserver les titres structurés indépendamment de leur taille, remplacer les symboles décoratifs improvisés par une iconographie cohérente. Recette : titres par écran, focus visible, zoom, contraste de chaque état et contrôle des styles calculés. Le thème sombre n’est pas développé ; son absence n’est pas ici qualifiée, à elle seule, de non-conformité.

<a id="r02"></a>
### R02 — En-tête et bloc marque

**Références :** [en-tête](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/en-tete), [code](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/en-tete/code-de-l-en-tete), [bloc marque](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/bloc-marque).

**Règles DSFR :** identifier le service en tête de toutes les pages, conserver la structure de marque, le nom du service et le retour à l’accueil. Intégrer les fonctions additionnelles dans les emplacements prévus et respecter la déclinaison mobile.

**Constat :** [SiteFrame.tsx](../../frontend/src/design-system/SiteFrame.tsx) utilise `fr-header`, `fr-logo`, `fr-header__service` et les ressources locales officielles. Le nom renvoie à l’accueil. Le compte et les menus métier sont placés dans le contenu, séparément de l’en-tête.

**Recette :** présence sur toutes les routes et états d’authentification ; identité non déformée ; comportement mobile et ordre de lecture. L’ajout de classes officielles ne suffit pas à valider une variante d’en-tête avec navigation.

<a id="r03"></a>
### R03 — Liens d’évitement

**Référence :** [liens d’évitement](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/liens-d-evitement).

**Règles DSFR :** placer cet accès avant l’en-tête, accessible dès les premières tabulations ; proposer au minimum l’accès au contenu et rendre le lien visible au focus.

**Constat :** `SiteFrame` contient `fr-skiplinks`, `href="#contenu"`, un `main` unique et `tabIndex={-1}`. Ce parcours est couvert par [dsfr.spec.ts](../../e2e/dsfr.spec.ts). La règle `.si-main:focus` mérite une recette de visibilité lors du déplacement de focus ; ne pas supprimer globalement l’indication du focus des commandes.

**Recette :** première tabulation, activation du lien, poursuite de la navigation dans le contenu, y compris après changement de page.

<a id="r04"></a>
### R04 — Pied de page

**Référence :** [pied de page](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/pied-de-page).

**Règles DSFR :** terminer les pages par un pied cohérent ; sa version minimale comprend l’identité, les liens obligatoires et la mention de licence. Il ne reproduit pas la navigation principale.

**Constat :** `SiteFrame` fournit la marque et les quatre liens institutionnels, mais sa partie basse ne contient que la mention « Prototype de travail ». Les liens légaux/d’accessibilité et la zone de licence du modèle complet ne sont pas implémentés.

**Application au SI :** compléter les emplacements avec les informations effectivement établies pour le service ; ne pas inventer de déclaration de conformité ou de contenu juridique. La finalisation de ces contenus reste une dépendance de mise en production, identifiée dans [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

<a id="r05"></a>
### R05 — Navigation principale

**Référence :** [navigation principale](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/navigation-principale).

**Règles DSFR :** placer la navigation directement sous l’en-tête ; limiter son premier niveau à huit entrées et conserver une hauteur maîtrisée. Identifier la destination active. Choisir une organisation cohérente des sous-niveaux et la déclinaison mobile adaptée.

**Constat :** [WorkspaceNavigation.tsx](../../frontend/src/design-system/WorkspaceNavigation.tsx) emploie `fr-nav`, `aria-current` et une commande mobile reliée par `aria-controls`. Dans [AdminLayout.tsx](../../frontend/src/admin/AdminLayout.tsx), le menu ADMIN compte **onze entrées**. `LocalWorkspace` peut en construire neuf selon les droits cumulés. Les menus sont sous le titre et les informations du compte ; le CSS autorise leur retour à la ligne. L’ouverture mobile est spécifique, pas celle de l’en-tête officiel.

**Application au SI :** regrouper les destinations sans retirer de droit ; distinguer navigation entre pages et onglets internes. Recette : ADMIN, chaque profil métier, mobile, route active, accès clavier et absence de menus masqués hors écran.

<a id="r06"></a>
### R06 — Boutons et liens

**Références :** [bouton](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/bouton), [lien](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/lien).

**Règles DSFR :** un bouton déclenche une action, un lien conduit à une destination. Hiérarchiser les actions ; privilégier une action primaire et éviter deux primaires côte à côte. Les boutons suivent les variantes bleues prévues. Donner un libellé bref, explicite, orienté vers l’action ; ne pas écrire tout le texte en capitales.

**Constat :** 116 déclarations MUI `Button`, un `ButtonBase`, des liens React Router et quelques boutons natifs. Le thème ressemble au DSFR, sans en reprendre systématiquement le balisage. Les boutons des cellules et compteurs sont des actions légitimes lorsqu’ils ouvrent une fiche ou filtrent sur place.

**Recette :** action principale identifiable, type `button`/`submit` explicite selon le contexte, nom accessible, focus et activation clavier ; distinguer « Ouvrir la fiche » et une véritable navigation URL. Ne pas rendre chaque action de filtre primaire par défaut.

<a id="r07"></a>
### R07 — Formulaires, champs textuels, aides et erreurs

**Références :** [champ de saisie](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/champ-de-saisie), [code du champ](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/champ-de-saisie/code-du-champ-de-saisie), [code du formulaire](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/formulaire/code-du-formulaire).

**Règles DSFR :** libellé visible associé au champ par `for`/`id`, aide rattachée au libellé, placeholder facultatif ne tenant pas lieu de libellé. Grouper les ensembles pertinents par `fieldset` et `legend`. Relier les messages au contrôle ; le modèle prévoit un groupe de messages, ses états et une annonce adaptée. Employer les états requis, erreur, succès et désactivation de manière cohérente.

**Constat :** `StudyForm`, `StudyWorkflow`, `StudyReviewWorkflow`, administration et documents reposent sur `TextField`. Le thème place le libellé au-dessus, mais les aides MUI restent généralement sous le champ. Les regroupements sont souvent des `Stack`/`Paper`, pas des ensembles de formulaire nommés.

**Application au SI :** créer un champ partagé DSFR acceptant libellé, aide, requis, erreur, description et identifiants ; les variantes Client, pilotes et RP fournissent leurs paramètres. Recette : erreurs serveur/champ, conservation des valeurs, annonce de validation, libellés longs et petits écrans. Les règles métier existantes restent inchangées.

<a id="r08"></a>
### R08 — Nombres, dates, filtres temporels et fenêtre mensuelle

**Équivalent :** [champ de saisie](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/champ-de-saisie), composé avec R07 et R09. Aucun widget officiel unique ne représente le filtre temporel métier complet.

**Constat :** [DateFilterFields.tsx](../../frontend/src/admin/studyViews/DateFilterFields.tsx), [MonthWindow.tsx](../../frontend/src/admin/studyViews/MonthWindow.tsx), capacités, distributions et planification combinent listes et champs `date`, `month`, `number`.

**Application au SI :** expliciter l’unité (heures, pourcentage), les bornes et le format attendu ; relier les erreurs d’intervalle aux champs concernés. Garder deux ensembles nommés distincts : **échéance des études retenues** et **mois affichés**. Conserver année/mois, avant/après, intervalle et dates absentes. La fenêtre de 18 mois est une exigence du SI, pas une règle DSFR.

**Recette :** saisie clavier, bornes inversées, mois sans données, valeur zéro, décimales françaises, erreur compréhensible même sans couleur et restitution du filtre actif. Les calendriers natifs du navigateur ne deviennent pas des calendriers DSFR par application du thème.

<a id="r09"></a>
### R09 — Listes à choix unique

**Référence :** [liste déroulante](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/liste-deroulante).

**Règles DSFR :** employer la liste pour un choix unique lorsque le nombre d’options et l’espace le justifient ; envisager des boutons radio pour une courte liste et des cases pour plusieurs choix. Fournir un libellé explicite et les états de formulaire.

**Constat :** `TextField select` et 77 déclarations de `MenuItem` produisent des sélecteurs MUI non natifs : nature, priorité, parc, site, profil, condition temporelle, etc.

**Application au SI :** une liste simple DSFR native convient aux choix uniques ordinaires ; préserver les codes métier, options autorisées et libellés de parc avec priorité. Recette : lecture du libellé et de la sélection, clavier, option vide, erreur et désactivation.

<a id="r10"></a>
### R10 — Listes multiples et autocomplétion

**Référence :** [liste déroulante riche](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/liste-deroulante-riche), **bêta sans code fourni** au moment de la consultation ; [cases à cocher](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/case-a-cocher).

**Règles DSFR :** la variante riche vise notamment les choix multiples et la recherche dans une liste ; garder des libellés lisibles et fournir aides et erreurs. Pour peu de choix multiples, un groupe de cases est adapté.

**Constat :** deux `Autocomplete` sont déclarés dans `StudyList`, et plusieurs sélecteurs MUI multiples servent aux filtres, compétences ou habilitations. Ils ne doivent pas être présentés comme un composant officiel stable déjà intégré.

**Application au SI :** conserver les sélections cumulées. Pour une intégration reposant sur le code stable, composer un panneau de cases et des tags supprimables ; pour de longues listes, documenter et tester explicitement la composante personnalisée de recherche/sélection. Recette : sélection/désélection clavier, état annoncé, conservation des choix invisibles après recherche, absence de doublons.

<a id="r11"></a>
### R11 — Cases à cocher et interrupteurs

**Références :** [case à cocher](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/case-a-cocher), [interrupteur](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/interrupteur).

**Règles DSFR :** les cases permettent plusieurs choix ou une valeur binaire dans un formulaire. L’interrupteur change immédiatement un état opposé à l’autre, sans validation supplémentaire ; ses libellés doivent permettre d’identifier cet état.

**Écart établi :** [ReferencePage.tsx](../../frontend/src/admin/ReferencePage.tsx) et [UserPage.tsx](../../frontend/src/admin/UserPage.tsx) modifient avec `Switch` une valeur ensuite soumise par « Enregistrer ». Cet usage correspond à une **case à cocher**. Les cases de sélection de revue et de sites simulés restent appropriées dans leur principe.

**Application au SI :** changer le contrôle visuel des valeurs enregistrées en bloc sans modifier leur transaction. Recette : libellé, état coché, groupe nommé, focus et comportement au clic sur le libellé.

<a id="r12"></a>
### R12 — Filtres et tris intégrés aux colonnes

**Équivalent :** composition [bouton](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/bouton), [formulaire](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/formulaire/code-du-formulaire), [modale](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/modale) et [tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau). Le [menu déroulant](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/menu-deroulant), bêta, est destiné aux actions contextuelles ; ce n’est pas un formulaire de filtres prêt à l’emploi.

**Constat :** [FilterMenu.tsx](../../frontend/src/admin/studyViews/FilterMenu.tsx) assemble `Button`, `Popover` et un bloc `role="dialog"`. La commande indique l’ouverture, mais n’est pas reliée au panneau par un identifiant `aria-controls`. Son nom accessible « Filtrer… » omet l’indicateur visuel d’ordre de tri. `StudyList` transmet déjà `sortDirection` à MUI : il serait inexact d’affirmer que toute sémantique de tri est absente.

**Application au SI :** garder l’entrée unique par en-tête, les filtres et tris cumulés. Relier commande/panneau, annoncer filtre actif et rang de tri, permettre fermeture par Échap et retour au déclencheur. Rendre lisible l’ordre des tris sans dépendre uniquement de plusieurs `aria-sort`. Réutiliser ce contrat pour `PlanFilters` ; aucune seconde barre dupliquée.

**Recette :** deux filtres + deux tris, suppression indépendante, zéro résultat, changement de profil, panneau en bord d’écran, clavier et lecteur d’écran. Les filtres temporels et la fenêtre mensuelle restent distincts.

<a id="r13"></a>
### R13 — Tableaux de données

**Références :** [tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau), [accessibilité du tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau/accessibilite-du-tableau).

**Règles DSFR :** réserver le tableau aux données comparables ; donner une légende pertinente (`caption`) et des en-têtes correctement associés. Pour les structures complexes, expliciter les relations `id`/`headers` ; utiliser `scope` selon la structure. Prévoir le débordement horizontal, une première colonne persistante lorsque nécessaire, les actions/sélections aux emplacements cohérents. Aligner les nombres à droite et indiquer les unités dans les titres. Le tri doit avoir un état identifiable.

**Écart établi :** aucune des 12 déclarations MUI `Table` et trois tables HTML n’a de `caption` dans le code. Plusieurs ont un `aria-label`, ce qui constitue une information utile, sans reproduire le modèle complet. `DataTable` n’impose pas de titre accessible. Les variantes n’utilisent pas toutes la structure `fr-table`. Les en-têtes figés n’impliquent pas une première colonne figée. L’alignement numérique doit être repris colonne par colonne.

**Application au SI :** un socle commun pour portefeuille, référentiels, revue, alertes et exports tabulaires, avec une variante dédiée aux saisies. Préserver les colonnes permises par profil. Recette : légende, en-têtes, navigation dans les cellules interactives, vide, pagination, nombres et défilement mobile. Le tableau d’impression conserve sa contrainte propre R26.

<a id="r14"></a>
### R14 — Tableau de pointage hebdomadaire

**Équivalent :** [tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau) + champs R07/R08. Le DSFR ne définit pas le calcul des totaux ni le contrôle hebdomadaire métier.

**Constat :** [WeeklyGrid.tsx](../../frontend/src/admin/project/WeeklyGrid.tsx) comporte les jours, études/activités, saisies, pied de total et éléments figés. Les champs portent des noms comprenant la cible et le jour ; c’est une bonne base. La légende de tableau manque. Une confirmation `window.confirm` subsiste.

**Application au SI :** conserver lundi–vendredi et les totaux ; rattacher chaque saisie à la ligne et à la colonne, annoncer les erreurs quotidiennes, distinguer valeur vide/zéro et lecture seule. Employer une confirmation cohérente pour les modifications non enregistrées.

**Recette :** saisie intégrale au clavier, total de colonne, dépassement de plafond, commentaire, changement de semaine et retour de focus après confirmation.

<a id="r15"></a>
### R15 — Pagination

**Référence :** [pagination](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/pagination).

**Règles DSFR :** positionner la pagination en bas de liste ; identifier la page courante et permettre l’accès aux extrémités. Afficher un ensemble limité de numéros avec ellipse lorsque nécessaire, avec un comportement cohérent des commandes précédent/suivant.

**Écart établi :** `DataTable` et `StudyList` utilisent `TablePagination`, compteur et flèches MUI, sans les liens numérotés ni les accès début/fin du modèle DSFR.

**Application au SI :** conserver le choix du nombre de lignes comme contrôle distinct si utile ; composer la pagination officielle à partir de l’état existant. Recette : première/dernière page, filtre réduisant le nombre de pages, page courante annoncée, maintien d’un focus utile et retour vers les résultats.

<a id="r16"></a>
### R16 — Onglets et panneaux

**Références :** [onglet](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/onglet), [code de l’onglet](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/onglet/code-de-l-onglet).

**Règles DSFR :** réserver les onglets à des contenus liés d’une même page, en nombre contenu. Nommer la liste ; lier chaque `tab` à son `tabpanel` avec des identifiants, `aria-controls` et `aria-labelledby`. Gérer sélection, tabulation et navigation clavier ; conserver le panneau actif identifiable et accessible.

**Constat :** `ProjectWorkspace` dispose de ces relations ; `CentralStudyValidation` aussi, bien qu’il ne présente qu’un onglet. Les couples de `ReportWorkspace`, `SuperClientWorkspace` et `SimulationResults` ne déclarent pas toutes ces associations de panneaux. MUI gère les boutons d’onglet, mais ne crée pas automatiquement les panneaux métier.

**Application au SI :** partager un composant onglets/panneaux ; un titre de section peut remplacer l’onglet solitaire. Recette : flèches, tabulation, panneau annoncé, conservation des valeurs en changeant d’onglet.

<a id="r17"></a>
### R17 — Accordéons et sections repliables

**Référence :** [accordéon](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/accordeon).

**Règles DSFR :** employer l’accordéon pour des contenus secondaires sur une page longue ; éviter d’y dissimuler l’information essentielle. Les recommandations excluent l’accordéon dans une modale et déconseillent les composants complexes à l’intérieur.

**Constat :** quatre `Accordion` MUI, deux `details` natifs et cinq `Box component="details"` coexistent. Historiques et validations peuvent être rendus dans les fiches latérales ; la simulation replie aussi des tableaux et des diagnostics.

**Application au SI :** harmoniser les sections de texte réellement optionnelles ; garder les décisions, blocages et formulaires requis immédiatement visibles. Pour les historiques longs d’une fiche modale, préférer une section dédiée ou une page de détail. Recette : titre, état ouvert/fermé, clavier et absence de commandes essentielles cachées.

<a id="r18"></a>
### R18 — Modales, tiroirs et confirmations

**Références :** [modale](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/modale), [accessibilité](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/modale/accessibilite-de-la-modale).

**Règles DSFR :** utiliser une fenêtre focalisée pour une tâche circonscrite. Prévoir un nom lié au titre, la sémantique de dialogue, la modalité effective, le focus initial/confiné/restitué, la fermeture clavier et le blocage du défilement de fond. Éviter les opérations trop complexes dans cette fenêtre.

**Constat :** 12 `Dialog`, cinq `Drawer`, un `Popover` et des confirmations navigateur. `ReviewStudyPanel` définit explicitement un dialogue nommé ; les autres tiroirs doivent être vérifiés dans le DOM. MUI peut générer certaines associations : l’absence d’un attribut explicite dans le TSX n’établit pas à elle seule un défaut du DOM. Une fiche latérale n’est pas un « menu latéral » DSFR. Revue, histogramme et fiches peuvent superposer des fenêtres.

**Application au SI :** un wrapper partagé de modale, avec titre/retour de focus ; une page de détail pour les tâches longues. Recette : ouvertures imbriquées, Échap, fermeture, annulation, réouverture, erreurs, fond non interactif et mobile. Les confirmations `beforeunload` du navigateur restent gérées par celui-ci.

<a id="r19"></a>
### R19 — Badges et tags

**Références :** [badge](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/badge), [tag](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tag).

**Règles DSFR :** le badge décrit un état et n’est pas interactif. Le tag sert à classer ou filtrer ; ses variantes sélectionnable et supprimable ont des interactions distinctes. Limiter les groupes de tags sélectionnables et préférer une liste de sélection pour un ensemble plus étendu.

**Constat :** 36 déclarations de `Chip` mélangent statuts, catégories et filtres supprimables. Un thème unique ne suffit pas à distinguer leurs sémantiques.

**Application au SI :** mapper les statuts d’étude sur des badges explicites ; catégories sur des tags ; filtres actifs sur des tags supprimables nommés. Un compteur filtrant reste un bouton, pas un badge cliquable. Recette : libellé toujours visible, suppression annoncée, état sélectionné, priorité lisible sans couleur et maintien du focus.

<a id="r20"></a>
### R20 — Alertes, attente et absence de données

**Référence :** [alerte](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/alerte).

**Règles DSFR :** placer le message près du contexte concerné, choisir une sévérité appropriée, identifier le problème et l’action possible ; la couleur ne suffit pas. Les titres et textes doivent être explicites.

**Constat :** 131 déclarations `Alert`, deux `CircularProgress`, un `LinearProgress` et des messages textuels. Certaines attentes utilisent déjà `role="status"` et des libellés. Le catalogue consulté ne fournit pas un composant générique de chargement équivalent à tous ces usages.

**Application au SI :** partager erreur, succès et information ; pour les opérations asynchrones, conserver une annonce non intrusive et l’état occupé de la région concernée. Ne pas transformer chaque vide normal en alerte. Une erreur réseau doit rester distinguée d’un portefeuille réellement vide. Recette : latence, échec, nouvelle tentative, annonce de succès unique et absence de changement de focus intempestif.

<a id="r21"></a>
### R21 — Parcours de création et historiques

**Référence :** [indicateur d’étapes](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/indicateur-d-etapes).

**Règles DSFR :** ce composant décrit un parcours linéaire de formulaire ou démarche, jusqu’à huit étapes ; il indique l’étape courante et n’est pas une navigation.

**Écart établi :** [StudyForm.tsx](../../frontend/src/admin/StudyForm.tsx) utilise un `Stepper activeStep={0}` pour exposer création, validation centrale et planification RP. Il décrit un cycle à plusieurs acteurs, pas les étapes successives du formulaire actuellement rempli.

**Application au SI :** présenter le cycle métier comme une liste explicative ; réserver l’indicateur DSFR à un éventuel vrai formulaire séquencé. `StudyPlanningHistory` et `StudyReviewWorkflow` demandent une liste chronologique structurée, avec indice, date, auteur et commentaire ; aucun composant de frise métier natif n’a été identifié. Recette : ordre chronologique, indice actuel, changement de site explicite et visibilité des décisions attendues.

<a id="r22"></a>
### R22 — Encadrés, compteurs et jauges de synthèse

**Références :** [mise en avant](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/mise-en-avant), [carte](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/carte), [tuile](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tuile).

**Règles DSFR :** la mise en avant isole une information complémentaire et s’emploie avec parcimonie ; elle ne remplace pas une alerte. Cartes et tuiles servent à présenter un accès vers un contenu, avec une structure cohérente dans leur collection.

**Constat :** l’accueil utilise un `fr-callout`. Les `Paper` de synthèse, compteurs de portefeuille et jauges de `StudyOverview` ne sont pas automatiquement des cartes DSFR. Les jauges décoratives sont accompagnées de valeurs textuelles, ce qui doit être conservé.

**Application au SI :** nommer chaque mesure, sa valeur, son unité et son périmètre. Employer des boutons avec état sélectionné pour les compteurs filtrants. Réserver les cartes de navigation aux destinations réelles. Recette : indicateurs compréhensibles sans leur couleur, clic et clavier équivalents, état sélectionné annoncé et titre de section correctement hiérarchisé.

<a id="r23"></a>
### R23 — Carte de chaleur du plan de charges

**Équivalent :** composition du [tableau](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/tableau), des [couleurs](https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/couleurs) et des règles de visualisation. Aucun composant heatmap prêt à intégrer n’a été identifié dans les références consultées. Une « carte » DSFR n’est pas cette matrice de données.

**Constat :** [LoadHeatmap.tsx](../../frontend/src/admin/LoadHeatmap.tsx) représente spécialité/site/mois par des cellules contenant des boutons nommés et des taux. La légende 0–100 % et les textes détaillés sont utiles. Son gradient vert–rouge HSL est personnalisé, donc ne provient pas de la palette DSFR. Le tableau n’a pas de `caption`.

**Application au SI :** conserver l’échelle 0–100 %, la fenêtre de 18 mois et les détails au clic, mais définir une palette officielle appropriée. Différencier textuellement 0 %, capacité nulle, donnée absente, donnée incertaine et dépassement de 100 %. Une saturation à 100 % ne doit pas masquer le taux réel.

**Recette :** lecture sans couleur, contrastes mesurés, légende et unité, annonce site/spécialité/mois/charge/capacité, focus visible sur chaque cellule et retour à la cellule après fermeture du détail.

<a id="r24"></a>
### R24 — Histogramme et représentation charge/capacité

**Références :** [extensions du DSFR](https://www.systeme-de-design.gouv.fr/version-courante/fr/communaute/extensions-du-dsfr), [documentation DSFR Chart](https://gouvernementfr.github.io/dsfr-chart/), [code et contrat des composants](https://github.com/GouvernementFR/dsfr-chart).

**Règles de l’extension :** les graphiques peuvent être contenus dans une `data-box` nommée, avec source et date ; le contrat relie la vue graphique et son alternative tabulaire. Les palettes et types graphiques sont documentés. Il s’agit d’une extension officielle, distincte du paquet principal déjà installé.

**Constat :** `LoadHeatmap` dessine un SVG nommé avec légende, barres, capacité et un tableau de valeurs. Ce tableau est un point positif, mais le graphique n’est pas une intégration DSFR Chart et ses contrôles restent MUI.

**Application au SI :** retenir l’histogramme comme candidat à cette extension, ou documenter la composition personnalisée si elle est conservée. Garder source SI, date d’actualisation, unités, légende, valeurs et accès aux études. Ne pas introduire de téléchargement CDN : les ressources doivent rester locales pour l’usage hors ligne.

**Recette :** cohérence entre données filtrées, barres et tableau ; valeur zéro, capacité dépassée, étiquette longue, clavier, lecture d’écran et redimensionnement.

<a id="r25"></a>
### R25 — Simulation par site, trajectoires et déplacements

**Équivalents :** R07–R20 pour les contrôles et tableaux, [DSFR Chart](https://github.com/GouvernementFR/dsfr-chart) pour les barres/jauges pertinentes. L’algorithme de déplacement des études est une logique métier sans équivalent DSFR.

**Constat :** `SimulationComparison` construit des barres avec `Box role="img"` et un libellé avant/après/capacité ; `SimulationResults` mélange onglets, sites sélectionnables, accordéons, tableaux et fenêtres. `SimulationDisplacements` expose les conséquences. Les données utiles sont présentes, mais les composants et interactions ne sont pas uniformisés.

**Application au SI :** même légende et échelle pour les comparaisons, tableau associé pour les séries, badge d’état distinct des boutons de sélection, titre clair de la simulation et des impacts. Garder les informations de déficit et de nouvelle échéance en texte. Corriger les onglets, replis et modales selon R16–R18 avant de qualifier l’ensemble.

**Recette :** seuls les mois modifiés apparaissent dans le détail prévu à cet effet ; concordance des heures déplacées et échéances ; valeurs avant/après lisibles sans couleur ; sélection clavier des sites. Ne modifier ni les priorités ni les plafonds métier au titre de l’audit graphique.

<a id="r26"></a>
### R26 — Revue Super Client et impression

**Équivalent :** assemblage des boutons, badges, champs, tableau, modale et alertes ci-dessus ; pas de composant DSFR « revue » unique.

**Constat :** `SuperClientReview` utilise une grande modale, des compteurs filtrants, des options et `StudyList` ; `ReviewStudyPanel` ouvre le détail. `ReviewPrint` génère une table HTML et [reviewPrint.css](../../frontend/src/admin/review/reviewPrint.css) organise l’A4 paysage, l’en-tête répété et les annexes. Cette feuille de style n’est pas une preuve de conformité DSFR d’un document imprimé.

**Application au SI :** réemployer les composants communs ; éviter une succession de modales complexes, conserver une sélection de revue explicite et son nombre d’études. À l’impression, titre, date, périmètre, unités et statut restent compréhensibles sans interaction ni couleur. Corriger également la légende du tableau imprimé.

**Recette :** sélection vide/multiple, filtres conservés, ouverture/retour d’une fiche, aperçu PDF, coupures de lignes/pages et absence de commandes inutiles à l’impression. Les données internes exclues du Super Client restent exclues.

<a id="r27"></a>
### R27 — Documents structurés et rédaction

**Équivalents :** formulaire/champs R07, tableaux R13, accordéons R17, modales R18, badges R19. Un éditeur documentaire structuré n’est pas un composant DSFR « ajout de fichier ».

**Constat :** `DocumentContentEditor` et `DocumentWorkspace` assemblent des zones de texte, sélections, listes de documents, versions, réservations et fenêtres. Le contenu est saisi de manière structurée, sans éditeur visuel riche autonome recensé.

**Application au SI :** distinguer titres de section, aides de rédaction, statut documentaire et commandes d’enregistrement/validation. Réutiliser les champs et messages communs, conserver l’enregistrement du brouillon sans réindiçage. Recette : sauvegarde, erreur, reprise, nouvelle version, libération du numéro, confirmation et limites d’accès. Ne pas ajouter un composant d’envoi de fichier sans besoin correspondant.

<a id="r28"></a>
### R28 — Exports et téléchargement

**Référence :** [lien](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/lien), et [catalogue des composants](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants), qui signale l’ancien composant « Téléchargement de fichier » comme remplacé par des variantes de lien/carte/tuile.

**Règles d’application :** un fichier déjà disponible se présente comme un lien de téléchargement informatif ; une génération d’export déclenchée par l’utilisateur reste une action de bouton. Le format et les informations de téléchargement utiles doivent être identifiables ; ne pas inventer une taille avant génération.

**Constat :** `ExportActions`, `ExportWorkspace`, documents et Super Client créent notamment des téléchargements via requête puis Blob. Leur adaptation relève donc d’abord des boutons, états d’attente et erreurs, pas d’un lien statique ajouté artificiellement.

**Recette :** libellé/format, périmètre exporté cohérent avec l’écran, attente et erreur annoncées, téléchargement utilisable au clavier, droits inchangés. L’exclusion documentaire du pilote central reste indépendante du design.

<a id="r29"></a>
### R29 — Recherche contextuelle

**Référence :** [barre de recherche](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/barre-de-recherche).

**Règles DSFR :** distinguer recherche globale et recherche locale au contenu ; nommer explicitement la recherche et donner une largeur de saisie suffisante. Éviter plusieurs barres concurrentes sur le même écran.

**Constat :** certains écrans métier, notamment `WorkforceWorkspace`, filtrent localement des personnes ; les menus de colonnes proposent aussi une recherche parmi les options. Ce n’est pas une recherche globale du site.

**Application au SI :** garder un champ de filtre simple lorsqu’il restreint une liste sans soumission ; employer la barre dédiée pour une réelle recherche avec action. Ne pas réintroduire la recherche globale retirée des portefeuilles. Recette : nom précisant le périmètre, effacement, aucun résultat et annonce des résultats si nécessaire.

<a id="r30"></a>
### R30 — Connexion, compte et mode test

**Équivalents :** bouton, liste, alerte ; [en-tête connectée](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants/en-tete-connectee), référence **bêta sans code fourni** consultée pour l’organisation du compte.

**Constat :** `AdminLayout`, `AuthProvider` et `CallbackPage` gèrent connexion, déconnexion, rôle effectif et mode test. Les permissions restent calculées et vérifiées côté backend. Le fournisseur d’identité externe n’est pas audité ici.

**Application au SI :** rendre l’identité et le profil effectif lisibles dans une zone stable ; isoler le mode test par un message explicite, sans multiplier les navigations primaires. La connexion OIDC existante ne devient pas un bouton FranceConnect/ProConnect : aucun service correspondant n’est intégré.

**Recette :** session absente/expirée, erreur de retour, changement de rôle, profil sans accès et absence de fuite de données lors du passage d’un profil à un autre. Ces critères de non-régression métier complètent la vérification du composant visuel.

## 4. Corrections à ordonner

Ces priorités sont celles de l’audit, pas les priorités P0/P1/P2 des études. Aucun batch métier supplémentaire n’est lancé.

| Ordre | Travail proposé | Critère de fin |
|---|---|---|
| 1 | Contrats communs : champs, boutons, badges/tags, messages, tableaux, modales et onglets | Variantes documentées et tests des interactions ; plus de correction différente par profil |
| 2 | Corriger les écarts établis : `caption`, onglets/panneaux, nom/liaison des filtres, interrupteurs, couleur CSS invalide | Vérification DOM/clavier et contrôles de code correspondants |
| 3 | Réorganiser navigation, pagination et parcours de formulaire | Huit entrées principales maximum ; pagination conforme ; indicateur d’étapes employé pour un vrai parcours |
| 4 | Traiter les compositions denses : fiches, simulation, revue | Pas d’accordéons complexes dans les modales ; parcours de focus complet et accès aux informations essentielles |
| 5 | Adapter heatmap/histogrammes/trajectoires aux palettes et contrats graphiques | Légendes, valeurs et alternatives cohérentes ; contraste mesuré ; fonctionnement hors ligne |
| 6 | Compléter le pied de page avec les contenus du service et réaliser la recette transversale | Contenus validés, contrôle de chaque profil et production des preuves de recette |

La modification s’appuiera sur les configurations existantes de [studyViews/config.ts](../../frontend/src/admin/studyViews/config.ts) et les formulaires partagés. Les paramètres par profil doivent porter sur les colonnes, champs, libellés et actions autorisés, pas créer une seconde implémentation graphique. Un choix de migration MUI vers wrappers DSFR doit expliciter le comportement React ; ne pas démarrer en parallèle deux moteurs contrôlant les mêmes composants DOM.

### Suivi — correction n°1

Le socle de [contrats communs](DSFR_COMPOSANTS.md) est implémenté : champs natifs,
boutons, badges/tags distincts, messages, tableaux, modales et onglets contrôlés.
Il est utilisé dans les composants partagés de création, de portefeuille, de
filtres temporels, de ventilation, d’administration et de pilotage. Les variantes,
les consommateurs migrés et les limites figurent dans cette documentation.

Cette première adoption corrige aussi les légendes des tableaux partagés et les
relations des onglets du pilotage central. Elle ne termine pas la correction n°2 :
les autres tableaux, onglets, interrupteurs et la couleur de `CapacityMonths`
restent recensés. Les sections 1 à 3 et l’export d’inventaire sont conservés comme
**photographie avant correction**, et non comme état actualisé de chaque fichier.
Les étapes 2 à 6 ne sont pas déclarées réalisées. La recette de cette correction
a validé 92 tests frontend et huit parcours Chromium, ainsi que lint, typage et
compilation.

## 5. Contrôles effectués et limites

**Effectué pour cet audit :** inventaire AST de tous les TSX hors tests, revue manuelle des composants et compositions, rapprochement avec la documentation officielle de présentation/code/accessibilité, repérage des points d’entrée par profil et de l’historique Git. Les fichiers de tests existants ont été lus comme preuves de couverture, pas assimilés à une certification.

Les sept parcours E2E et les 81 tests mentionnés dans [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) concernent la précédente intégration. Ils vérifient une partie du fonctionnement ; ils ne prouvent pas le respect de chaque règle recensée ici. Cette livraison documentaire n’a ni rejoué tous les parcours métier ni exécuté un audit complet de lecteur d’écran ou de contraste.

**Validation des livrables documentaires :** 53 fichiers couverts ; 1 528 occurrences identiques entre CSV et JSON ; 30 familles et 441 liens locaux vérifiés sans erreur ; script vérifié avec Node puis rejoué dans l’image locale, sans téléchargement, avec des exports strictement identiques. Aucun test backend ni migration n’est requis pour cette livraison sans changement applicatif.

**Recette restant nécessaire après corrections :** mêmes contrôles de composants pour ADMIN, pilote central, pilote local, chef de section, RP, Client et Super Client ; puis fenêtres, filtres, tri multiple, formulaires invalides, chargement, vide, mobile, zoom et impression. Inclure des données volumineuses, des libellés longs et des permissions réduites. Conserver les droits, le fonctionnement hors ligne et les règles métier déjà validées.

Aucun pourcentage global de conformité n’est calculé : compter les classes `fr-*` ou les occurrences JSX ne permettrait pas de le justifier.

### Suivi — correction n°2

Les légendes des tableaux restants (dont impression), les relations des onglets
Super Client/simulation et les identifiants des panneaux RP sont corrigés.
Les filtres partagés annoncent le sens et le rang des tris ainsi que leur état actif.
Les deux interrupteurs de formulaire sont remplacés par la case à cocher DSFR
commune, sans enregistrement immédiat. La couleur native invalide de
`CapacityMonths` est remplacée par le token CSS DSFR d’erreur.

Le périmètre et les limites sont détaillés dans [DSFR_COMPOSANTS](DSFR_COMPOSANTS.md#extension--correction-n2).
Les inventaires initiaux restent une photographie avant correction. Cette étape
ne vaut pas conformité globale DSFR/RGAA et ne réalise pas les corrections 3 à 6.

**Recette correction n°2 :** 96 tests frontend (27 fichiers), lint, typage et
compilation réussis. Le contrôle AST vérifie les légendes de toutes les déclarations
de tableaux TSX. Les parcours navigateur couvrent les cases à cocher et leur
validation, les panneaux Super Client/pilotage, les filtres, les sélections de
simulation, les portefeuilles, le RP et les ressources DSFR locales.
Aucun changement backend ou migration ; données de recette dans une base éphémère.
Les huit parcours Chromium concernés sont validés (sept dans la passe complète,
puis le parcours administration après adaptation du test au clavier natif DSFR).
Le frontend local a été redémarré sans téléchargement ; ses contrôles de santé
et ceux de l’API sont réussis. L’environnement de recette a été supprimé.

### Suivi — correction n°3

Navigation regroupée : huit entrées ADMIN et six au maximum pour les accès locaux
cumulés, sans retrait de destination. Sous-menus nommés, destination active,
fermeture clavier et comportement mobile partagés. Pagination commune DSFR dans
`StudyList` et `DataTable` : numéros, ellipses, accès aux extrémités, bornes,
compteur et retour du focus aux résultats. Le cycle multi-acteurs de création
n’utilise plus un indicateur d’étapes de formulaire : il est expliqué par une liste.

Les contrats et limites figurent dans [DSFR_COMPOSANTS](DSFR_COMPOSANTS.md).
Les changements portent sur `WorkspaceNavigation`, `AdminLayout`, `LocalWorkspace`,
`Pagination`, `Table`, `StudyList`, `DataTable`, `StudyForm` et les styles de composition,
avec leurs tests et parcours associés. Ni dépendance, ni règle backend, ni migration.
Les corrections 4 à 6 ne sont pas lancées.

**Recette correction n°3 :** 99 tests frontend (28 fichiers), huit parcours Chromium,
lint, typage et compilation réussis. La navigation ADMIN est contrôlée sur desktop
et mobile, au clavier, avec huit entrées de premier niveau. Le frontend local a
été reconstruit hors ligne et redémarré ; contrôles de santé frontend/API réussis.
La base de recette éphémère est supprimée, sans modification des données de travail.

### Suivi — correction n°4

Les fiches de portefeuille (RP, pilotes, Client, Super Client), détails mensuels
de heatmap/simulation et revue Super Client utilisent une vue de contenu nommée
avec retour explicite, au lieu de tiroirs ou dialogues complexes. La fiche issue
d’une revue ou d’un mois remplace visuellement sa vue source, conservée avec ses
filtres et sélections. Focus initial sur le titre, retour au déclencheur et masquage
des vues précédentes sont partagés par `DetailView`.

Les quatre accordéons complexes des historiques et simulations sont remplacés
par des sections visibles. L’impression de revue est adaptée aux vues non modales.
Voir [les contrats, consommateurs et limites](DSFR_COMPOSANTS.md).
Aucune règle métier, donnée, dépendance ni migration n’est modifiée. Les corrections
5 et 6 ne sont pas lancées ; l’éditeur documentaire et les fenêtres courtes ne sont
pas refondus par cette étape.

**Recette correction n°4 :** 100 tests frontend (29 fichiers), lint, typage et
compilation validés à la reprise du 27 septembre 2026. Huit parcours Chromium
avaient été validés avant l’interruption, avec une vérification supplémentaire
de la revue après l’ajustement d’impression : PDF généré, vue de détail unique,
focus sur le titre puis restitué au déclencheur. Le test commun couvre aussi le
retour à deux niveaux et la conservation des valeurs de la vue source.
Les conteneurs de recette isolés ont été supprimés ; aucun jeu de données de
travail n’a été réinitialisé.

### Suivi — correction n°5

Palette officielle commune, carte de chaleur par paliers de 20 % sur 0–100 %,
taux réels et états particuliers conservés. Histogramme avec capacité en trait
discontinu, dépassement hachuré, figure nommée, source/date et accès à son tableau.
Trajectoires par site avec totaux avant/après explicites et alternatives tabulaires
complètes. Les valeurs inconnues restent distinctes de zéro. Contrastes mesurés :
texte/carte ≥ 11,50:1 ; séries/fonds ≥ 4,92:1.

Les compositions React/SVG locales sont conservées, selon l’option documentée
pour R24 ; DSFR Chart n’est pas installé. Les limites, couleurs, règles de lecture
et fichiers concernés sont dans [DSFR_COMPOSANTS](DSFR_COMPOSANTS.md).
Aucune nouvelle dépendance, migration ou modification de calcul métier.
La correction n°6 reste à traiter.

**Recette correction n°5 :** 105 tests frontend (31 fichiers), huit parcours
Chromium, lint, typage et compilation réussis. Le parcours DSFR a été rejoué après
le dernier ajustement des repères : exploration de l’histogramme réseau coupé,
accès clavier à son tableau et retour à la cellule d’origine. Capture examinée ;
contrastes calculés automatiquement. Le frontend a été reconstruit hors ligne,
redémarré et ses contrôles de santé sont réussis. La base de recette a été supprimée.

### Ajustement demandé après la correction n°5

Les fiches d’étude et les détails de carte de chaleur/simulation reviennent dans
des panneaux superposés nommés avec fermeture et restauration du focus. Les
conséquences et tableaux mensuels de simulation sont de nouveau repliables.
Cette orientation utilisateur remplace ces choix de présentation de la correction
n°4. La revue et son impression restent en vues dédiées. Contrats actualisés dans
[DSFR_COMPOSANTS](DSFR_COMPOSANTS.md).

Validation de cet ajustement : lint, typage et build frontend réussis ; 105 tests frontend et cinq parcours navigateur réussis (contrats DSFR, Client, carte de chaleur, simulation par site, revue Super Client). Le parcours Super Client a été relancé après répartition des fixtures de la base isolée entre les cinq organismes fictifs. Aucune donnée métier de l’application n’a été modifiée.
