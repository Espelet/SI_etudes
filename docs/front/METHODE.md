# Méthode de conception du frontend

## Cadre

La source métier est le [CDCF](../CDCF.md), complété par les
[CDCF par profil](../CDCF_PROFILS/README.md). La [roadmap](../ROADMAP.md)
autorise le périmètre du lot ; les [permissions](../PERMISSIONS.md) et les
[ADR](../adr/) fixent les contraintes transverses. L'interface reflète les
réponses autorisées par le backend : une différence d'affichage ne constitue
jamais un contrôle d'accès.

Chaque évolution se définit par **un profil, une décision ou tâche, un écran,
un résultat observable**. On complète les pièces ci-dessous au niveau de
détail nécessaire au changement. Une correction de libellé ne justifie pas une
nouvelle maquette ; un nouveau parcours de validation, si.

| Étape | Livrable et questions à résoudre | Condition pour avancer |
|---|---|---|
| 1. Besoin | Référence CDCF, profils, décision attendue, données, droits, cas limites, mesure de succès | Le périmètre et les contradictions métier sont arbitrés |
| 2. Parcours | Actions de l'utilisateur, réponses du SI, états vides/erreurs, retours en arrière et passage entre profils | Les acteurs concernés reconnaissent le scénario |
| 3. Wireframes | Hiérarchie des informations, navigation, commandes, place disponible sur grand et petit écran | Les tâches principales se comprennent sans décor visuel |
| 4. Design system | Correspondance avec les composants DSFR, variantes métier, clavier, focus, texte alternatif des graphiques | Aucun composant nouveau sans besoin explicite et règle documentée |
| 5. Maquette interactive | États et transitions cliquables pour les parcours risqués ; données fictives représentatives | Le représentant métier valide les tâches et les libellés |
| 6. Recette de conception | Scénarios et résultats attendus, décisions prises, limites et points ouverts | Une base vérifiable est disponible pour coder |
| 7. Conception technique | Composants à réutiliser, données et contrats API déjà existants, états à gérer, découpage des responsabilités | L'implémentation prévue sert chaque écran sans dupliquer la règle métier |
| 8. React | Composants partagés configurés par profil, appels API, états et rendu | Les scénarios sont vérifiés sur le périmètre autorisé |

Le dossier est versionné avec le lot. Chaque exigence reçoit un identifiant
stable (exemple `PC-F01`) présent dans le parcours et la recette. Les liens
renvoient aux fichiers de référence plutôt que de recopier les règles métier.
Les captures et prototypes externes éventuels sont accompagnés d'une description
textuelle versionnée ; aucun outil de maquette particulier n'est imposé.

## Application au POC

Le code ayant précédé cette méthode, les dossiers créés aujourd'hui sont des
**reconstitutions**, pas des validations fictives. Ils indiquent explicitement
les écrans présents, les règles documentées, les points à vérifier en atelier
et les écarts éventuels. La première base détaillée est le
[pilote central](pilote-central/README.md) ; les autres profils figurent dans
l'[inventaire transversal](PROFILS_ET_ECRANS.md).

Pour un prochain changement, mettre à jour les étapes 1 à 7 **avant** de
modifier le composant React concerné. Si le besoin révèle une modification du
cycle métier, des droits, du schéma ou du contrat API, la décision rejoint les
documents communs et le lot correspondant avant l'interface.
