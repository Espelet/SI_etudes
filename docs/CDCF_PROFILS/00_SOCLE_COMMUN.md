# CDCF — Socle commun du SI Études

Version de travail — 11 septembre 2026. Support d’expression du besoin et de
validation métier, construit à partir du POC. Le POC permet d’éprouver un usage ;
il ne prouve pas à lui seul que le besoin est exhaustif ou la solution industrialisable.

## Objectifs de service

- Disposer d’une information partagée sur les demandes, engagements, travaux et livrables.
- Éviter les ressaisies entre RP, section, site et pilotage central.
- Identifier les décisions à prendre et leur responsable.
- Rapprocher charge prévisionnelle et moyens disponibles sans confondre capacité théorique et engagement réalisable.
- Conserver les justifications des changements et permettre la réversibilité des données.

Les gains attendus doivent être mesurés en atelier : temps de préparation d’une
revue, taux de ressaisie, proportion de données complètes, temps de validation,
fiabilité des prévisions et nombre de dossiers bloqués sans responsable identifié.
Aucune valeur cible n’est fixée sans mesure de départ et décision métier.

## Statut des exigences

- **Base POC** : besoin exprimé et exploré dans le POC, à confirmer comme exigence cible.
- **Cible non réalisée** : besoin documentaire, notamment atelier ; aucune disponibilité opérationnelle revendiquée.
- **Question / proposition** : décision à prendre ; ne constitue pas une permission ni une fonction à développer d’office.

Les fiches ne remplacent pas les décisions déjà prises et ne déclenchent aucun nouveau
batch. Les choix ultérieurs seront tracés et réconciliés avec le CDCF principal.
Les anciens paragraphes des documents historiques ne doivent pas être additionnés
sans tenir compte de leurs corrections.

## Profils et frontières

| Profil | Périmètre de référence | Décisions principales | Limites retenues pour la base POC |
|---|---|---|---|
| RP | Études affectées et activité personnelle | Propositions de plan, blocage et clôture ; contenu documentaire | Pas de validation finale du plan ; pas d’administration de capacité |
| Chef de section | Sa section + activité RP personnelle | Première validation plan/clôture/documents ; validation du blocage | Pas d’onglet Équipe et capacités ; pas d’autres sections |
| Pilote local | Son site/BE et ses sections | Affectation, validation finale plan/clôture/documents, capacité locale, contrôle hebdomadaire | Pas de transfert multisite ; pas de réservation documentaire |
| Pilote central | Tous les sites | Entrée de la demande, priorisation et choix/changement de site | Ni administration des comptes, ni contrôle hebdomadaire, ni capacité individuelle éditable, ni accès documentaire détaillé |
| Administrateur | Administration transverse | Comptes, rôles, référentiels et audit | À distinguer des responsabilités métier ; privilèges de test à revoir en production |
| Client — nouveau profil cible | Toutes les demandes de son organisme | Création d’études et suivi externe | Statut, échéance communiquée et commentaires destinés au Client ; pas de données internes détaillées |
| Opérateur atelier | À définir précisément | Saisie et suivi d’exécution envisagés | Cible non réalisée ; pas d’accès implicite à toutes les études |

Le chef de bureau d’études n’est pas un profil distinct : il est assimilé au pilote
local. L’administrateur et le pilote central sont deux profils distincts.
La matrice ci-dessus est une synthèse, pas un inventaire technique exhaustif des droits.

## Données métier et définitions à stabiliser

| Objet / notion | Base de travail | Point à préciser en atelier |
|---|---|---|
| Étude | Identité stable, référence AAAA-MM-XXXX générée, titre, description, site, nature, parc, priorité, interlocuteurs | Champs indispensables à l’ouverture versus qualification ultérieure ; doublons et import |
| Interlocuteurs | Client, bénéficiaire, prescripteur, contact technique | Personne ou organisme ? Référentiel partagé ou saisie libre ? |
| Site/BE et section | Site = BE ; section rattachée au site ; RP affecté | Cumul de sites, équipes temporaires et délégations |
| Nature | RAC ; ETO ; Ingénierie de production ; Innovation/MCO-T ; Innovation/Hors MCO-T ; Expertise technique | Définition de chaque catégorie et unicité du choix |
| Parc et priorité | Parc transverse ; niveaux P0, P1, P2 | Responsable de classement et évolution de priorité en cours d’étude |
| Charge estimée | Volume total prévu, consommé inclus dans les contrôles de planification du POC | Estimation totale ou reste à faire saisi indépendamment ? |
| Consommé | Somme des pointages de l’étude | Corrections, validation, import d’autres outils et date de consolidation |
| Reste à charge | Estimation moins consommé ; les projections utilisent un reste non négatif | Présentation du dépassement et distinction avec avancement technique |
| Spécialités d’étude | Deux spécialités et parts totalisant 100 % dans le POC | Une spécialité unique, plus de deux ou évolution des parts selon les phases ? |
| Spécialités de personne | Une ou deux parts cumulées ≤ 100 % | Part non distribuée, polyvalence, qualifications et réserve de capacité |
| Capacité / MACAP | Jours ouvrés × plafond journalier × disponibilité mensuelle × part de spécialité | Congés, jours fériés, temps partiel, missions, renforts et charges hors étude |
| Dates | Début, échéance souhaitée et fin planifiée distincts | Date d’engagement client, jalons, historique des dates demandées et granularité |
| Indice de planification | A initial, puis B…Z, AA lors des replanifications validées | Affichage des études jamais planifiées ; moment exact du changement d’indice |
| Indice documentaire | Version du document, indépendante de l’indice de planification | Règles de diffusion, annulation et conservation |

Les jeux fictifs automobiles ne définissent pas le périmètre métier final des parcs.
Le recalage de données de démonstration sans surcharge n’est ni une règle de gestion
qui repousse automatiquement les échéances réelles ni une preuve de faisabilité.

## Cycle de vie de référence

| Déclencheur | Initiative | Validation / effet | État obtenu |
|---|---|---|---|
| Création | Pilote central ou local | Enregistrement de la demande | Ouvert |
| Acceptation initiale | Pilote central | Validation de l’entrée dans le processus | À planifier |
| Affectation section puis RP | Pilote local ; possibilités chef de section à confirmer | Désignation du responsable, sans engagement d’heures | À planifier tant que le plan n’est pas validé |
| Proposition initiale | RP affecté | Chef de section puis pilote local | En cours après décision locale |
| Besoin de replanifier | Dépassement heures/date ou demande RP | Proposition commentée, chef de section puis pilote local | À replanifier, puis En cours avec nouvel indice après validation |
| Blocage | RP, avec justification | Chef de section | Bloquée après validation |
| Fin des travaux | RP | Chef de section puis pilote local | Terminée après décision locale ; sortie du plan futur |
| Changement de site | Pilote central, confirmation explicite | Retrait section/RP/plan courant, conservation de l’historique | À planifier sur le nouveau site ; reprise du circuit local |

L’état métier et l’état d’une demande de validation sont distincts. « Validation de
section attendue » n’est pas synonyme d’étude planifiée. Un refus doit être motivé.
L’indice ne change pas lors d’une simple ouverture de formulaire ou d’un refus.
Les acteurs doivent savoir ce qui reste en vigueur pendant une proposition.

## Exigences transverses et recette

| ID | Attendu | Critère à éprouver |
|---|---|---|
| TR-01 | Accès limité au rôle et au périmètre | Un accès direct hors périmètre est refusé, même sans passer par l’interface. |
| TR-02 | Source de données unique | Le pointage enregistré met à jour les vues autorisées sans ressaisie. |
| TR-03 | Traçabilité des engagements | Une replanification permet de retrouver ancien/nouveau plan, auteur, commentaire et décisions. |
| TR-04 | Information prioritaire lisible | Le profil identifie son action attendue sans parcourir toute la fiche. |
| TR-05 | Filtres et tris cohérents | Les valeurs multiples et tris successifs s’appliquent avant pagination ; le périmètre n’est jamais élargi. |
| TR-06 | Erreurs explicites et absence de perte silencieuse | Une saisie refusée conserve les valeurs utiles et explique comment corriger. |
| TR-07 | Décisions concurrentes maîtrisées | Une décision sur une demande déjà remplacée est rejetée et invite à actualiser. |
| TR-08 | Projections explicables | Charges, capacité, hypothèses, inconnues et reliquats sont accessibles ; absence de capacité n’est pas un taux nul. |
| TR-09 | Exports réutilisables | Identifiants, relations et historiques autorisés sont exportables ; l’horizon d’écran ne tronque pas l’export global. |
| TR-10 | Documents issus de données structurées | Les rendus correspondent à la version validée ; la sauvegarde d’un brouillon ne réindice pas automatiquement. |
| TR-11 | Consultation des changements de site | Départ, arrivée, date et acteur sont retrouvables ; effets sur l’affectation explicités avant confirmation. |
| TR-12 | Recette indépendante du jeu nominal | Des cas de surcharge, capacité nulle, refus, absence de valideur et données incomplètes sont testés. |

## Qualités de service à contractualiser

Aucun seuil ci-dessous n’est réputé accepté. Le métier fixe les besoins ; l’équipe
technique proposera ensuite les moyens et les mesures.

| Sujet | Question de cadrage | Preuve attendue |
|---|---|---|
| Volumétrie | Combien de sites, utilisateurs simultanés, études actives, pointages et documents ? | Jeux et essais représentatifs |
| Temps de réponse | Délai acceptable pour fiche, pointage, plan, simulation et export ? | Mesures par parcours et volume |
| Disponibilité | Horaires critiques, interruption maximale et reprise attendue ? | Engagement de service et essai de reprise |
| Sauvegarde | Quelle perte de données maximale et quel délai de restauration ? | Restauration testée, responsabilités identifiées |
| Postes et réseau | Navigateurs, terminaux atelier, qualité du réseau, usage hors ligne ? | Essais sur conditions réelles ; démarrage Docker hors ligne ≠ application utilisable sans réseau |
| Accessibilité | Besoins clavier, lisibilité, contraste, usage tactile, contraintes des utilisateurs ? | Recette avec utilisateurs représentatifs |
| Sécurité | Classification des données, habilitations, journalisation, conservation ? | Matrice approuvée et essais d’accès |
| Interopérabilité | Quelles sources font autorité et quels échanges sont nécessaires ? | Contrats de données, règles de rapprochement et reprise |
| Support | Qui traite erreurs, données incorrectes et demandes d’évolution ? | Circuit de support et procédures |

## Décisions structurantes non résolues

1. Auto-validation d’un chef de section agissant comme RP et règles de suppléance.
2. Priorité entre demande de blocage, planification et clôture si une autre demande est pendante.
3. Levée du blocage : le POC propose un circuit RP/section et conserve une route locale historique ; choisir une règle unique.
4. Notifications, relances et délais attendus de décision : ne pas les présumer existants.
5. Annulation, réouverture d’étude terminée, abandon, fusion et doublons : compléter le cycle.
6. Moment d’affectation : certains parcours de création du POC permettent une affectation précoce, alors que le cycle demandé prévoit la validation centrale d’abord.
7. Charge d’une étude bloquée, non estimée ou transférée : comment doit-elle peser dans les prévisions ?
8. Paramètres de simulation : niveau d’engagement, règles de priorité, horizon des reports et conséquence des retards sur les autres études.
9. Conservation et accès aux données historiques après changement de site ou de personne.
10. Autorité de gestion de chaque référentiel et séparation des droits administratifs/métier.

Ces questions doivent être arbitrées avant de figer la spécification correspondante,
pas résolues implicitement en reproduisant le code du POC.

## Sources et portée

Sources : [CDCF historique](../CDCF.md), [roadmap](../ROADMAP.md),
[permissions](../PERMISSIONS.md), [modèle de données](../DATA_MODEL.md),
[ADR 0007](../adr/0007-study-review-workflow.md),
[évolutions frontend](../front/FRONT_PILOTE_CENTRAL.md) et échanges de conception du POC.
La [stack technique](../STACK_TECHNIQUE.md) décrit la solution expérimentée, sans
remplacer les besoins fonctionnels exposés ici. Ce dossier n’est pas un audit
exhaustif de conformité de toutes les routes et interfaces du POC.

Le [CDCF Client](07_CLIENT_CIBLE.md) étend la cible : création également possible par un Client habilité, avec statut Ouvert et validation centrale inchangée. Cette évolution n’est pas encore implémentée dans le POC.

### Programmation du profil Client — 25 septembre 2026

Cette extension est inscrite au [batch 12](../BATCH_12.md), non implémenté.
Les intégrations externes et le durcissement passent aux batches 13 et 14.
L’organisme Client constitue un périmètre distinct du site de production ; un
transfert de site conserve l’accès Client. Le suivi externe ne réutilise pas les
données internes sans sélection explicite. Les décisions encore ouvertes dans
la fiche Client doivent être arbitrées avant les développements concernés.

## Mise en œuvre du batch 12 — décisions appliquées

Le [batch 12](../BATCH_12.md) implémente le dépôt sans site et le suivi organisme.
Le pilote central choisit le site ; le RP propose l’échéance, transmise au Client
après validation chef de section puis pilote local. Le formulaire inclut le parc.
ADMIN gère organismes, comptes et reprise explicite des études. Les commentaires
externes suivent le plan approuvé ; les commentaires internes restent confidentiels.
Voir [ADR 0008](../adr/0008-client-portal.md), qui précise les questions antérieures.
Les autres options d’atelier restent à arbitrer. Le Super Client est une proposition
du [batch 13](../BATCH_13.md), non une extension déjà active des droits Client.
