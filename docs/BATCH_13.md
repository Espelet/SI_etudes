# Batch 13 — Super Client : vision transversale

Statut : implémenté, recette validée.

## Décisions validées

- Tous les organismes actifs, uniquement leurs études Ouvertes, À planifier,
  En cours, À replanifier et Bloquées. Études terminées et sans organisme exclues.
- Lecture seule : aucun dépôt, affectation, arbitrage de charge ni validation.
- Les huit fonctions SC-01 à SC-08 sont retenues.
- Suivi externe : organisme, besoin, parc, nature, priorité de l’étude, statut,
  dates souhaitée/communiquée et commentaires publiés. Aucun site, responsable,
  charge, pointage, capacité, commentaire interne ou document interne.
- ADMIN attribue l’habilitation transverse. Le Super Client n’a pas de rattachement
  organisme, site, section ou compétence. Aucun compte créé par migration.

## Fonctions livrées

| ID | Fonction | Comportement |
|---|---|---|
| SC-01 | Portefeuille transversal | Tableau commun, organisme visible ; tri initial échéance communiquée puis souhaitée, dates absentes à la fin |
| SC-02 | Synthèse | Compteurs par statut, organisme et parc ; clic ouvrant le portefeuille filtré |
| SC-03 | Échéancier mensuel | Nombre de besoins souhaités et d’engagements communiqués par mois, dont engagements au-delà du besoin ; clic pour consultation |
| SC-04 | Alertes | Date non communiquée, dépassée ou après le besoin ; blocage et replanification, sans motif interne |
| SC-05 | Fiche externe | Réutilise la fiche Client, avec organisme et alertes ; commentaires publiés uniquement |
| SC-06 | Filtres et tris | Menus des en-têtes, filtres cumulables et multisorts ; filtres temporels et critère secondaire de suivi externe |
| SC-07 | CSV externe | Exporte toutes les lignes filtrées/triées, pas seulement la page, avec permission client.export et audit |
| SC-08 | Revue | Sélection indépendante des filtres, récupération serveur des données actuelles, synthèse datée imprimable |

L’échéancier et les compteurs portent sur tout le portefeuille actif. Les deux
colonnes mensuelles regroupent les mêmes études selon deux dates différentes et
ne sont pas additionnables. Les filtres du tableau n’affectent pas ces synthèses.
Le bouton de sélection de vue remplace la sélection courante (maximum 200).

## Contrats et sécurité

Migration 0030 : rôle SUPER_CLIENT, permissions client.transverse et client.export,
plus users.self. ADMIN reçoit les deux permissions pour le mode de test ; les
routes transverses demandent néanmoins le rôle effectif SUPER_CLIENT. Pas de
permission client.portal, studies.manage, exports.read ni permission documentaire.

Routes sous `/api/v1/super-client` : GET studies, GET studies/{id}, POST export,
POST review. Les deux POST ne modifient aucune étude. L’export écrit une trace
d’audit. Les identifiants demandés sont revérifiés ; clôture, désactivation de
l’organisme ou sélection hors périmètre bloque l’opération entière (409).
Une désactivation de compte retire l’accès dès la requête suivante.

La projection externe Client est partagée. Repositories pour les requêtes,
service pour périmètre, statuts et alertes, schémas de réponse explicites.
Les CSV utilisent la protection existante contre l’interprétation de formules.

## Jeu de démonstration

Cinq organismes fictifs : Atelier Mobilité Nord, Centre Maintenance Ouest,
Service Véhicules Est, Atelier Automobile Sud, Plateforme Technique Centre.
Un profil Client par organisme, un collègue du premier organisme et un profil
Super Client fictif. Les profils n’ajoutent aucun mot de passe ni secret.

`python -m app.seed_clients --attach-existing` en conteneur backend, en mode test,
répartit de façon stable les études non rattachées ou déjà liées aux organismes
DEMO_CLIENT…DEMO_CLIENT_E. Un organisme extérieur à cette liste est préservé.
Réexécution sans modification inutile ; changements de rattachement audités.
Sites, sections, RP, charges et dates ne changent pas. Les échéances publiques
manquantes des études déjà validées/planifiées sont reprises avec mention de démo,
comme dans le provisionnement Client existant.

## Limites explicites

- Dernière échéance approuvée et commentaires publiés ; aucun historique de dates
  n’est inventé à partir des commentaires internes.
- Export : 5 000 études maximum par vue ; revue : 200 maximum.
- Synthèses en mémoire sur le portefeuille externe ; volumétrie de production
  et agrégation paginée à dimensionner avant généralisation.
- Revue ponctuelle, non conservée comme dossier ni envoyée par messagerie.
- Pas de notification, modification réelle du plan, accès aux terminées ou aux
  études sans organisme. Batches 14 et 15 non engagés.

## Recette

- 73 tests frontend réussis, dont synthèse vers portefeuille filtré, échéancier
  vers filtre mensuel, sélection/CSV identiques, revue datée et refus serveur.
- 8 tests backend ciblés réussis : isolation Client, périmètre Super Client,
  exclusion des données internes, clôturées et organismes désactivés, export,
  revue, révocation, mode test, répartition en cinq organismes et idempotence.
- Aller-retour Alembic jusqu’à 0030 et contrôle d’alignement modèle/schéma réussis.
- 3 parcours Chromium réussis : dépôt Client/validation, filtres portefeuille/plan,
  Super Client multiorganisme avec téléchargement CSV et génération PDF imprimable.
- Typage Python/TypeScript, lint backend/frontend et build réussis.

Principaux fichiers : migration 0030 ; clients/transverse_schemas.py,
transverse_service.py, transverse_router.py et repository.py ; users/service.py ;
seed_clients.py ; SuperClientWorkspace.tsx ; StudyList.tsx, studyViews/config.ts,
AdminLayout.tsx, UserPage.tsx et api.ts. Tests dédiés backend/frontend/Chromium.

## Application au jeu de travail

Migration 0030 appliquée, frontend/backend sains. Les 368 études ont été réparties
ainsi : Nord 74, Ouest 74, Est 74, Sud 73, Centre 73. Six profils Client (dont deux
pour le Nord) et un Super Client fictif sont présents. Le Super Client affiche
seulement les études non terminées de ce jeu.

Comparaison des empreintes avant/après sur identifiant, référence, site, section,
dates et heures : identiques. Aucune échéance publique supplémentaire n’a dû être
publiée lors de cette redistribution. Seconde exécution : zéro création, zéro
rattachement modifié, zéro publication. Sauvegarde locale préalable conservée hors Git.

## Revue des besoins et engagements — présentation enrichie

La revue utilise un instantané externe daté : compteurs, tableau, fiche latérale
et impression lisent les mêmes données retournées par le serveur. Elle n'ajoute
aucune permission, mutation métier, migration ni donnée interne.

- En-tête : date de génération, études et organismes représentés ; retour à la
  sélection et fermeture sans perdre les études sélectionnées.
- Quatre compteurs cliquables : sans échéance communiquée, échéance dépassée,
  engagement au-delà du besoin, bloquée ou à replanifier. Les comptes portent sur
  toute la sélection, peuvent se recouper et ne s'additionnent pas.
- Tableau partagé configuré `review` : statut, étude, organisme, parc, nature,
  priorité, date souhaitée, échéance communiquée, écart au besoin et dernière
  communication. Les filtres de date sont distincts et sans repli implicite.
  Le filtre d'indicateur et les critères du tableau se cumulent ; tris multiples.
- Ordre initial : études avec alerte, puis échéance communiquée la plus proche
  (date souhaitée lorsque non communiquée). Écart en jours calendaires ; valeurs
  absentes en fin de tri. Description complète et communications dans la fiche.
- Fiche latérale : statut, contexte externe, besoin, interlocuteur, dates comparées
  et commentaires publiés dans l'ordre chronologique. Aucun commentaire inventé
  lorsqu'aucune explication externe n'a été publiée.
- Impression : choix explicite sélection complète / vue filtrée, toutes les pages
  du tableau ; regroupement par organisme et fiches en annexe facultatifs.
  La sélection complète reprend l'ordre initial, la vue filtrée conserve les tris.
  Le document affiche une synthèse en première page, un tableau compact avec
  en-têtes répétés, une pagination et la date de génération, en A4 paysage.
  « Imprimer / PDF » ouvre le dialogue natif, permettant l'enregistrement PDF.

Les styles paginés sont vérifiés sous Chromium ; l'affichage des pieds de page
peut varier dans les autres moteurs d'impression. L'échéancier reste dans son
onglet. Pour obtenir une situation actualisée, fermer et préparer une nouvelle revue.

Fichiers : `review/SuperClientReview.tsx`, `ReviewStudyPanel.tsx`, `ReviewPrint.tsx`,
`reviewPrint.css`, `superClientReviewData.ts`, configuration/tableau partagés,
`SuperClientWorkspace.tsx`. Tests dédiés de revue et parcours Chromium mis à jour.

Recette du complément revue : 78 tests frontend réussis, typecheck, lint et build
validés. Deux parcours Chromium (filtres communs et Super Client) passent ; le
parcours Super Client est revérifié après stabilisation des styles d'impression.
Le PDF généré comporte au moins deux pages (synthèse puis tableau). Contrôle
visuel de la fenêtre réalisé. Aucun changement backend ni migration pour ce lot.
Frontend reconstruit et redémarré ; jeu de travail conservé.
