# Proposition de méthode de travail pour la suite du frontend

**Statut : proposition à discuter avant de l'appliquer aux prochains travaux.**
La [méthode de conception](METHODE.md) définit les pièces à produire. Ce plan
précise comment organiser les itérations à partir du POC actuel, sans ajouter
un batch métier ni transformer les wireframes reconstruits en décisions validées.

## 1. Partir d'une décision utilisateur, pas d'un composant

Pour chaque itération, choisir une question concrète, par exemple : « Sur
quelle spécialité et quel site devons-nous ouvrir une discussion de charge ce
mois-ci ? ». Nommer le profil, l'écran d'entrée, l'action attendue et les
informations nécessaires. Relever ensuite le CDCF, le cycle, les permissions,
les API et l'interface actuelle. Consigner les écarts entre besoin et POC dans
le dossier de conception concerné.

Un changement de règle métier, de droit, de schéma ou de contrat API retourne
aux documents communs et au batch autorisé. Une correction de présentation
reste dans le dossier frontend. Les droits ne sont jamais « réglés » par le
masquage d'un bouton.

## 2. Travailler par parcours court et vertical

Une itération couvre **une tâche et ses états** : vue d'entrée, filtres,
détail, résultat, retour, chargement, absence de données et erreur. Elle
comprend les variantes nécessaires des profils qui réutilisent l'écran.
Éviter d'ouvrir simultanément tous les onglets d'un profil.

| Séquence proposée | Objet | Pourquoi cet ordre |
|---|---|---|
| 1 | Pilote central : portefeuille → fiche → validation/choix du site | Établit la hiérarchie commune de l'étude et les actions selon le rôle |
| 2 | Pilote central : plan mensuel → cellule → études → fiche | Établit le contrat commun des filtres, graphiques et détails |
| 3 | Pilote central : indicateurs → décision → liste contributrice | Vérifie que les synthèses conduisent réellement à une action |
| 4 | Pilote central : simulation → comparaison → conséquences | Réutilise les repères visuels et la lecture de la charge déjà validés |
| 5 | Profils local, chef de section et RP sur les parcours partagés | Réutilise les composants validés avec les bons périmètres et actions |
| 6 | Client, Super Client et revue externe | Réutilise la structure sans exposer les données internes |
| 7 | Opérateur atelier | Conception cible distincte, après atelier métier ; absent du POC |

Cet ordre n'autorise aucun batch supplémentaire. La priorité effective d'une
itération peut changer selon le besoin métier exprimé.

## 3. Garder une chaîne de décision vérifiable

Pour chaque parcours :

1. **Cadrage** — renseigner besoin, profil, décision, données, droits, limites
   et critères de succès dans `01_BESOIN.md`.
2. **Atelier de parcours** — faire raconter la tâche nominale et un cas
   difficile par un utilisateur du profil ; noter l'ordre des informations,
   les hésitations et les termes métier. Mettre à jour `02_PARCOURS.md`.
3. **Wireframes** — proposer une version grand écran et petit écran avec
   états vide/chargement/erreur. Faire valider l'organisation des informations.
4. **Composants** — réutiliser les règles DSFR et les composants du dépôt ;
   documenter la variante nécessaire et les points encore ouverts.
5. **Prototype interactif** — relier les états de la tâche avec des données
   fictives ; faire réaliser la tâche à l'utilisateur, puis consigner les
   modifications demandées. Le prototype peut être externe ou local, mais sa
   version et ses décisions restent référencées dans le dépôt.
6. **Conception technique** — identifier les composants partagés, les données
   et les API disponibles. Faire apparaître explicitement tout écart backend.
7. **Implémentation** — réaliser un lot React ciblé, puis vérifier le parcours
   et les variantes de profils qui partagent ses composants. Mettre à jour la
   recette et les limites observées.

Un identifiant de besoin suit la même tâche du CDCF à la recette. La
validation métier porte sur l'ordre des informations et les décisions possibles ;
la vérification technique porte sur les données, les droits et le comportement
effectif. Ces deux résultats sont consignés séparément.

## 4. Définition d'une itération terminée

- Le parcours principal et au moins un cas limite sont compréhensibles sur
  grand et petit écran ; le retour conserve le contexte utile.
- Les libellés, unités, périodes et sources de données d'un graphique sont
  explicites ; ses valeurs restent consultables sans interpréter la couleur.
- Les composants communs sont réutilisés ; les différences de profil sont
  configurées et vérifiées, notamment pour le Client externe.
- La recette lie chaque critère à une observation ou indique « non vérifié ».
  L'atelier et les décisions qu'il a prises sont datés.
- Les fichiers changés, vérifications effectuées, limites et arbitrages encore
  ouverts sont notés sans annoncer une validation qui n'a pas eu lieu.

Pour la première reprise, utiliser le
[dossier du pilote central](pilote-central/README.md) comme matière à
présenter en atelier, commencer par la séquence 1, puis réviser ses wireframes
avant toute nouvelle modification du composant partagé `StudyList` ou de la
fiche `StudyOverview`.
