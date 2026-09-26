# CDCF — Opérateur atelier

> **Cible non réalisée dans le POC.** Le batch 08 a été reporté. Fiche incluse à la
> demande de l’utilisateur le 11 septembre 2026 pour préparer les ateliers métier.
> Aucune exigence de cette fiche ne vaut autorisation de lancer l’implémentation.

## Finalité et périmètre

Exécuter les opérations de réparation ou de contrôle à partir d’un dossier fiable,
saisir les résultats au poste de travail et conserver les preuves de réalisation.
Le périmètre d’accès reste à définir : atelier, site, équipe, ordre de travail,
matériel individuel et opérations affectées. Il ne peut être assimilé par défaut
à l’ensemble des études du SI.

## Exigences cibles issues du CDCF

| ID | Besoin | Attendu du SI | Critère de recette à préciser avec l’atelier |
|---|---|---|---|
| OA-01 | Retrouver le dossier applicable | Accéder à la gamme et à la version autorisée pour l’exécution. | L’opérateur voit clairement référence, indice et contexte du dossier ; un brouillon n’est pas pris pour une version diffusée. |
| OA-02 | Comprendre l’opération en cours | Afficher ordre, description, consignes, outillages, documents associés et points de contrôle. | Une opération peut être préparée sans recherche dispersée dans plusieurs documents. |
| OA-03 | Saisir un résultat | Enregistrer mesure, unité, conformité/non-conformité et commentaire selon la définition du contrôle. | La saisie est rattachée à la bonne opération, au dossier, à l’opérateur et à son horodatage. |
| OA-04 | Détecter un écart | Comparer les mesures aux valeurs nominales et tolérances lorsqu’elles sont définies. | Une valeur hors tolérance est explicitement signalée ; la décision de traitement reste attribuée à l’acteur habilité. |
| OA-05 | Suivre l’exécution | États envisagés : À réaliser, En cours, Réalisée, Contrôlée. | Les transitions, conditions obligatoires et rôles sont déterminés puis testés. |
| OA-06 | Reprendre un travail interrompu | Retrouver les opérations et résultats déjà enregistrés sans doublon. | Après interruption, la dernière saisie confirmée est identifiable. |
| OA-07 | Corriger avec traçabilité | Conserver la valeur antérieure, le motif et l’auteur d’une correction. | Une mesure corrigée n’efface pas silencieusement la preuve initiale. |
| OA-08 | Utiliser le SI au poste | Interface lisible et adaptée aux conditions d’atelier. | Parcours éprouvé sur le terminal, le réseau et les contraintes physiques réels. |

## Données produites et reçues

- Reçues : dossier applicable, gamme, opérations, outillages, plans, valeurs de contrôle.
- Produites : états d’exécution, valeurs mesurées, conclusions et observations.
- Références à définir : matériel ou composant individuel, numéro de série, lot,
  ordre de travail, instrument de mesure et éventuelles pièces justificatives.

Ces dernières références constituent des **questions de modèle métier**, pas des
objets déjà développés ou des champs réputés obligatoires.

## Échanges à organiser

1. RP et valideurs documentaires fournissent un dossier autorisé à l’exécution.
2. L’atelier réalise les opérations et remonte les résultats et écarts.
3. Un acteur qualité ou technique, à identifier, traite la non-conformité et autorise la suite.
4. Les résultats alimentent un dossier d’exécution distinct de la définition de la gamme,
   si plusieurs matériels utilisent le même document : règle à confirmer.

## Questions d’atelier

- **OA-Q01** — L’unité de suivi est-elle une étude, un dossier, un matériel individuel, un lot ou un ordre de travail ?
- **OA-Q02** — Un même dossier est-il exécuté plusieurs fois ou par plusieurs opérateurs ?
- **OA-Q03** — Qui affecte le travail et qui autorise la consultation d’un dossier ?
- **OA-Q04** — Qui contrôle le travail réalisé ? L’exécutant peut-il le contrôler lui-même ?
- **OA-Q05** — Une non-conformité bloque-t-elle la seule opération, le matériel ou tout le dossier ? Qui lève ce blocage ?
- **OA-Q06** — Faut-il photos, signature, identification d’instrument et justificatif de qualification ?
- **OA-Q07** — Que faire si une nouvelle version documentaire paraît pendant l’exécution ?
- **OA-Q08** — Quelles exigences de fonctionnement sans réseau, synchronisation et résolution des conflits ?
- **OA-Q09** — Quels terminaux, contraintes de gants, lumière, confidentialité et impression ?
- **OA-Q10** — Les heures atelier alimentent-elles le consommé études ou un autre système de production ?

## Recette métier envisagée

Choisir une gamme réelle anonymisée et deux exécutions distinctes. Faire réaliser
une opération avec mesure conforme, une avec écart, une correction et une reprise
après interruption. Vérifier l’identité du matériel/dossier, la version applicable,
les autorisations, la traçabilité et l’impossibilité de mélanger les résultats.
Les critères quantitatifs et les états restent à approuver avant développement.

## Décisions d’atelier

| Question / exigence | Décision | Priorité | Décideur | Date |
|---|---|---|---|---|
| À compléter | | | | |

Sources : [CDCF historique, profil atelier](../CDCF.md),
[socle commun](00_SOCLE_COMMUN.md), [index des ateliers](README.md).
