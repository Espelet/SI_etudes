# Création, affectation et planification des études

Décision utilisateur : le pilote central crée le besoin sur un site sans imposer
section, responsable, estimation ni fin planifiée. Le pilote local affecte ensuite
la section et le RP ; ce RP renseigne l’estimation et la fin planifiée.
Le chef de section conserve sa double fonction dans son seul périmètre.

La référence est générée côté serveur sous la forme AAAA-MM-XXXX, selon le mois
de création en Europe/Paris. Un compteur PostgreSQL transactionnel par mois évite
les doublons concurrents. Le plafond est 9999 créations par mois ; les références
existantes sont conservées et les compteurs initialisés depuis celles au bon format.

Migration 0025 : section nullable, affectation absente avant décision locale,
table des compteurs. « À affecter » décrit l’affectation, sans remplacer le statut
métier. Les études sans estimation restent visibles et signalent une charge inconnue.
Le retour à la migration précédente exige de réaffecter les études sans section.

PUT /studies/{id}/assignment contrôle le rôle local et le périmètre, l’activité
des référentiels et la compatibilité des spécialités. PUT /studies/{id}/planning
contrôle que l’acteur est le RP affecté (y compris chef de section dans sa fonction RP).
Le PUT général ne permet pas de contourner ces routes. Création, affectation et
planification sont auditées. L’administration conserve ses outils de test ; en
mode profil les permissions et le périmètre du profil testé s’appliquent.

Le formulaire de création présente besoin/interlocuteurs, périmètre/échéance, puis
affectation pour les profils locaux. Les paramètres de simulation restent simulables
mais ne sont plus recopiés comme estimation définitive à la création.
La fiche locale porte l’affectation ; la fiche personnelle porte « Ma planification ».

Recette : création centrale → présence dans le portefeuille local → affectation
locale → présence chez le RP → estimation RP → mise à jour des charges du pilotage.
Vérifier aussi les refus central/local sur les champs RP, les dates incohérentes,
les compteurs concurrents et l’aller-retour de migration sur une base vide.

Validation : 50 tests frontend, 52 tests unitaires backend, 4 tests PostgreSQL
ciblés (parcours, concurrence et migrations) ; lint, typage et build validés.
La suite historique d’intégration complète et les E2E navigateur n’ont pas été
relancés dans cette correction.
