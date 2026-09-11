# CDCF — Pilote local

> Version de travail issue du POC — 11 septembre 2026. À instruire et valider en atelier métier.
> Ce document exprime des attendus fonctionnels ; il ne vaut pas engagement de réalisation ni recette de production.

## Finalité et périmètre

Organiser la production de son site, affecter les études, engager les plans et maintenir une capacité prévisionnelle crédible.

Site/BE de rattachement, sections associées et RP du site. Le site et le bureau d’études représentent le même périmètre.

## Situations de travail à observer

Les ateliers doivent partir de cas réels anonymisés : traitement courant, urgence, absence d’un acteur, refus, correction et changement de périmètre. Pour chaque cas, relever les outils actuels, les ressaisies, la fréquence, le temps passé et les informations manquantes.

## Exigences fonctionnelles issues du POC

Toutes les lignes ci-dessous constituent une base issue du POC et des dernières décisions utilisateur, à confirmer. Les limites et questions finales ne sont pas des fonctionnalités acquises.

| ID | Fonction / besoin | Attendu du SI | Critère de recette métier |
|---|---|---|---|
| PL-01 | **Créer et qualifier un besoin** — Formaliser une étude pour validation centrale. | Saisir besoin, interlocuteurs, parc, priorité, nature, date souhaitée et site ; générer automatiquement la référence AAAA-MM-XXXX. | L’étude naît ouverte ; la création ne renseigne pas à la place du RP l’estimation et la fin planifiée. |
| PL-02 | **Affecter section puis RP** — Confier une étude validée à une organisation puis à une personne. | Permettre l’affectation de section seule, puis choisir un RP actif et compatible avec les spécialités. | Les choix restent dans le site ; une étude non validée ne passe pas par l’action d’affectation dédiée. |
| PL-03 | **Valider les engagements** — Approuver la planification et les replanifications après le chef de section. | Comparer plan proposé et plan courant, justification, charge et capacité ; approuver ou refuser avec motif. | L’accord local applique le plan et l’indice ; une décision locale avant celle de section est refusée. |
| PL-04 | **Clôturer après examen** — Prendre la décision finale de clôture. | Examiner la proposition RP prévalidée par le chef de section, le bilan et les livrables. | La validation finale retire l’étude du plan de charges sans effacer consommés, documents ou décisions. |
| PL-05 | **Maintenir la maquette capacitaire** — Décrire les moyens réellement mobilisables. | Consulter les personnes du site ; régler disponibilité mensuelle de 0 à 100 %, plafond journalier de référence 7,6 h et une ou deux spécialités avec parts cumulées ≤ 100 %. | Le calcul reflète ces paramètres ; changer la disponibilité ne réécrit pas les anciens pointages. |
| PL-06 | **Contrôler le pointage** — Disposer chaque semaine d’une activité fiable. | Consulter les semaines des RP du site, confirmer le contrôle et laisser un commentaire sans modifier silencieusement leurs saisies. | Une correction après contrôle rend visible la nécessité de le renouveler. |
| PL-07 | **Lire et filtrer le portefeuille** — Repérer les actions prioritaires de son site. | Combiner filtres et tris, consulter la fiche complète et les validations attendues ; ne pas enregistrer de périodes de consultation. | Les résultats, valeurs de filtre et exports autorisés respectent le même périmètre. |
| PL-08 | **Piloter la charge et aider l’affectation** — Comparer besoins et moyens avant décision. | Afficher les charges mensuelles et spécialités ; simuler un besoin saisi par paramètres pour aider au choix local du RP. | La simulation distingue résultat indicatif et affectation effective ; les données incertaines restent visibles. |
| PL-09 | **Superviser les documents** — Valider les livrables de son site sans se substituer au rédacteur. | Consulter réservations/versions, télécharger les rendus et valider après la section. | Le pilote local ne réserve pas de numéro et ne modifie pas le brouillon du RP. |
| PL-10 | **Exporter le périmètre local** — Exploiter et restituer les données sans ressaisie. | Disposer d’un onglet export distinct, pour tout le périmètre ou une sélection filtrée, avec les historiques autorisés. | Les études terminées restent exportables ; aucune personne ni étude hors périmètre n’est divulguée. |

## Données produites et responsabilité

- Création/qualification d’étude, section/RP affectés, ventilation des études.
- Disponibilités mensuelles, spécialités des personnes et plafond journalier.
- Décisions finales de planification et clôture, décisions documentaires, contrôles hebdomadaires.

Les données structurantes doivent être datées, attribuées à leur auteur et réutilisées sans ressaisie. La personne qui saisit une proposition n’est pas nécessairement celle qui la rend effective.

## Échanges avec les autres profils

- Central → besoin validé ou étude transférée → affectation locale.
- Section → propositions examinées → décision locale.
- RP → pointages → contrôle local ; local → capacité consolidée pour le central.

## Déroulé de recette à préparer

1. Préparer un compte pilote local, son périmètre, un cas nominal et un objet hors périmètre.
2. Exécuter les fonctions du tableau et noter, pour chaque ID, résultat attendu, résultat observé et preuve.
3. Introduire une valeur manquante, un refus ou une modification concurrente ; vérifier les explications et la conservation des données.
4. Vérifier les effets chez le profil destinataire et dans les restitutions communes.
5. Faire confirmer par le représentant métier les écarts bloquants et les améliorations souhaitées.

## Questions d’approfondissement

- **PL-Q01** — Quelle granularité de capacité faut-il réellement : personne, spécialité, section, renfort externe ?
- **PL-Q02** — Comment intégrer congés, absences, jours fériés et activités hors étude sans les déduire deux fois ?
- **PL-Q03** — Les parts de spécialités d’une personne changent-elles mensuellement ou restent-elles stables ?
- **PL-Q04** — Faut-il une charge réservée au management et aux aléas ? Qui définit cette réserve ?
- **PL-Q05** — Quels critères rendent un RP compatible : compétence déclarée, qualification, expérience, disponibilité ?
- **PL-Q06** — Que devient le contrôle hebdomadaire lors d’un changement de site du RP ?
- **PL-Q07** — Quelle procédure pour urgence, annulation d’étude, refus central ou retour au demandeur ?

## Décisions d’atelier

| Question / exigence | Réponse / décision | Priorité | Responsable de décision | Date | Critère validé |
|---|---|---|---|---|---|
| À compléter | | Indispensable / souhaitable / ultérieur | | | |

## Références

- [Socle commun et règles transverses](00_SOCLE_COMMUN.md)
- [CDCF historique](../CDCF.md)
- [Permissions et évolutions](../PERMISSIONS.md)
- [Cycle des propositions et validations](../adr/0007-study-review-workflow.md)
- [Retour au dossier d’ateliers](README.md)
