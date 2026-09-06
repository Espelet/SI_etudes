# Batch 07 — Génération et validation documentaire

## Parcours livré

Depuis Documents, le RP ou chef de section réserve un numéro et saisit le contenu
technique : objet, sécurité, opérations ordonnées, instructions, outillages,
caractéristiques à contrôler, valeurs attendues, tolérances, méthodes et conclusion.
Les champs de l’étude sont repris automatiquement. Le contenu d’un autre document
de la même étude peut être repris sans ressaisie ; cette reprise est une copie
explicite, sans modifier la source ni ses validations.

La création et la commande Nouvelle version créent un indice documentaire.
Le contenu reste modifiable en brouillon au même indice ; il est figé à la soumission. Les versions du batch 06
restent consultables ; créer une nouvelle version avant leur première soumission
pour constituer l’instantané de l’étude.

Le parcours est Brouillon → Soumis à validation → accord du chef de section →
accord du pilote local → Validé → Diffusé. Après le premier accord, l’état reste
Soumis à validation et l’écran indique l’attente du pilote local. Le refus à l’une
des deux étapes exige un motif ; une correction repart sur une nouvelle version
brouillon. La diffusion est une décision tracée, pas un envoi de mail.

Pendant la validation, aucune nouvelle version ni libération n’est permise.
Le réservataire peut libérer un numéro dont la dernière version est brouillon ou
refusée ; le numéro et son historique restent conservés. Les anciennes versions
validées ou diffusées gardent leur état lorsqu’une nouvelle version est créée.

## Permissions

- RP : documents des études affectées, création de versions, soumission, diffusion.
- Chef de section : mêmes fonctions dans sa section et première validation.
- Pilote local : consultation et téléchargement sur son site, seconde validation
  ou refus après l’accord du chef ; aucune réservation ni création de version.
- Pilote central et opérateur : aucun accès documentaire dans ce batch.

`documents.validate` est accordée aux chefs et pilotes locaux. Les services
contrôlent permission, périmètre actuel de l’étude, dernière version et étape.
Le verrou des écritures et les valeurs attendues (état et nombre de décisions)
refusent les demandes concurrentes ou devenues obsolètes avec HTTP 409.
L’admin peut tester successivement RP, chef et pilote local en mode développement,
sans changer ses rattachements. Cette simulation ne donne aucun droit documentaire
au profil central normal. Le contrôle indépendant de deux identités n’est pas
imposé : la double casquette du chef et la simulation admin restent utilisables.

## Données et API

Migration 0015 : contenu JSONB validé par Pydantic, instantané JSONB de l’étude,
état sur `document_versions`, `document_decisions` avec ordre unique par version,
auteur, identité affichée, date, action, états avant/après et commentaire.
Les événements de workflow sont aussi dans `audit_logs`, filtrés pour le central.
Les données antérieures ne sont pas réécrites. Le type Liste d’outillages est ajouté
sans écraser un type déjà paramétré avec ce code.

- POST `/documents/{id}/versions/{version_id}/workflow` : `action`,
  `expected_status`, `expected_decisions`, `comment`.
- GET `/documents/{id}/versions/{version_id}/export/pdf` ou `/export/docx` :
  téléchargement authentifié et contrôlé par périmètre.
- Les réponses des documents incluent état, contenu, instantané, décisions et
  actions possibles. Les anciennes routes de réservation/version restent valides.

Les modèles sont dans `backend/template`. Docxtpl/python-docx produisent le DOCX ;
WeasyPrint génère le PDF. Dépendances verrouillées, bibliothèques Pango et polices
installées dans Docker et la CI. Les fichiers sont générés à la demande en mémoire ;
PostgreSQL reste la source métier. Une modification des modèles peut changer la
mise en page d’un nouvel export, sans modifier le contenu versionné.

## Mise en route et recette

Reconstruire le backend pour installer les nouvelles dépendances, puis démarrer
la composition habituelle (`make up-dev-admin` pour le mode de test administrateur).
Le démarrage applique la migration 0015. Aucun compte par défaut n’est créé.

1. Préparer les données de démonstration puis sélectionner Responsable de projet.
2. Ouvrir Documents, choisir une étude et réserver une gamme avec une opération,
   un outillage et un contrôle ; télécharger PDF et DOCX dans son historique.
3. Soumettre puis passer Chef de section : valider ; vérifier l’attente du pilote.
4. Passer Pilote local : consulter et valider, sans bouton de réservation.
5. Revenir RP : diffuser et consulter les décisions avec auteur et date.
6. Créer une nouvelle version, soumettre puis refuser avec motif ; constater que
   l’ancienne version diffusée est conservée. Vérifier le refus des accès hors
   section/site et l’absence d’accès du profil central.

## Fichiers concernés

Module `backend/app/modules/documents`, registre des modèles, migration 0015,
`backend/template`, dépendances backend, Dockerfile et configurations Compose/CI ;
DocumentWorkspace, DocumentContentEditor, navigation RP et client de téléchargement ;
tests documentaires backend/API/frontend/E2E, test de migrations et documentation.

## Limites et travaux futurs

Les modèles fournis sont génériques et doivent être adaptés aux formats métier
souhaités. Pas de signature électronique, distribution par messagerie, stockage
binaire durable ni interface atelier : aucune exécution d’opération ou saisie de
résultat du batch 08 n’a été ajoutée.

La recette PostgreSQL et E2E nécessite le moteur Docker : son socket est inaccessible
dans cet environnement, y compris après tentative autorisée. La migration peut être
vérifiée en SQL hors ligne, mais son aller-retour réel et les scénarios API/E2E
ne doivent pas être considérés comme validés avant leur exécution en CI ou Docker.

## Vérifications effectuées

- Backend hors intégration : 26 tests réussis, dont les rendus PDF/DOCX réels pour
  les six types livrés et le type générique ; 38 tests d’intégration exclus.
- Frontend : 23 tests réussis ; exécution séquentielle pour éviter un dépassement
  du délai du test d’affectation préexistant sous charge parallèle.
- Ruff, formatage, mypy, ESLint, TypeScript et build frontend vérifiés.
- SQL Alembic de montée jusqu’à 0015 et de retour 0015 → 0014 généré.
- Scénario API de double validation/refus et scénario Playwright de simulation
  admin ajoutés ; non exécutés faute d’accès Docker.

## Correction — Sauvegarde des brouillons

Le dernier brouillon peut être enregistré sans changer son indice via
PUT `/documents/{id}/versions/{version_id}/draft`. Le contenu incomplet est accepté
en brouillon ; les opérations et contrôles doivent être complétés pour soumettre.
Chaque sauvegarde est historisée avec les valeurs avant/après. Une empreinte
obligatoire protège sauvegarde et soumission contre les modifications concurrentes.
Après soumission, le contenu reste figé. Une nouvelle version explicite reprend
le titre et la description de la création ; les motifs sont générés côté serveur.
Aucune migration nécessaire : les données existantes sont conservées.

Vérification de cette correction : 16 tests backend documentaires passent ; tests
frontend de formulaire simplifié et de sauvegarde incomplète au même indice ajoutés.
Ruff, mypy, TypeScript et ESLint vérifiés. La recette PostgreSQL/E2E reste à effectuer
avec Docker ; aucun changement de schéma n’est requis.
