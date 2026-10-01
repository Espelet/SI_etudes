# Jeu de travail automobile — pilotage central

Jeu entièrement fictif chargé le 6 septembre 2026. Le générateur recale les dates
sur la date d’exécution ; sa graine aléatoire est fixe. Les identifiants sont nouveaux
à chaque remplacement. Les noms et sujets ne représentent aucune donnée opérationnelle.

## Contenu

- Six sites existants conservés, identifiants et attributs inchangés, y compris
  Site de démonstration : CFD, DAI, DEMO_SITE, GIN, NPX et TLE.
- Une section automobile par site ; cinq personnes et 60 études par site.
- 30 personnes fictives : 24 responsables de projet et six chefs de section ayant
  aussi une activité RP. Deux spécialités cohérentes par personne, total 100 %.
  Disponibilité mensuelle explicite à 100 %, plafond journalier 7,6 h.
- Cinq parcs : Renault Clio, Peugeot 208, Citroën C3, Renault Mégane, Peugeot 308.
- Neuf spécialités : mécanique, hydraulique, carrosserie, soudure, électronique,
  électromécanique, optique, I3D, structures. I3D représente ici l’impression 3D.
- 360 études : réparation de composants et conception/fabrication d’outillages,
  estimées de 50 à 400 h, deux spécialités ventilées à 100 %, RP affecté, parc,
  priorité, nature, dates souhaitée/planifiée, client/atelier/budget fictifs renseignés.
- 60 terminées, 230 en cours, 10 bloquées, 60 ouvertes futures. Les six natures sont
  représentées. Les études en retard sont volontairement conservées pour les alertes.
- 5 094 pointages sur les jours ouvrés des quatre derniers mois environ : études,
  réunions techniques, formation/veille et assistance atelier. Une journée renseignée
  totalise 7,6 h. Les terminées ont un consommé égal à leur estimation, les autres
  conservent du reste à charge. Aucun pointage sur le futur ou le week-end.

Les anciennes données métier ont été supprimées, dont les documents, réservations,
versions, décisions, capacités historiques, études, personnels fictifs précédents et
journal. Le compte ADMIN actif et son identité de connexion sont conservés, sans
rattachement opérationnel. Rôles/permissions et statuts/priorités techniques sont
conservés pour maintenir les fonctionnalités. Une trace `synthetic_reset` consigne
le remplacement. Les personnes ajoutées n’existent pas dans Keycloak et ne peuvent
pas se connecter ; aucun mot de passe n’a été généré.

## Accès et reproduction

Se connecter avec l’administrateur, choisir le profil de test Pilote central, puis
ouvrir Pilotage, Plan de charges ou Simulation par site. Recharger la page pour
vider les anciennes données conservées par le navigateur.

Prévisualisation sans suppression, depuis la racine du dépôt :

```sh
docker compose exec -T backend uv run --frozen python -m app.seed_working
```

Après sauvegarde, remplacement explicite (destructif pour les données métier) :

```sh
docker compose exec -T backend uv run --frozen python -m app.seed_working --replace-business-data
```

Le module doit être présent dans l’image (reconstruction backend ou synchronisation
Compose watch). Il exige ROLE_TESTING_ENABLED=true et une base migrée. Les opérations
sont transactionnelles et vérifient les contraintes différées avant commit.

Sauvegarde préalable de cette exécution :
`.local/backups/before-automotive-w9VavK.dump` (format pg_dump personnalisé, inventaire
pg_restore vérifié, non versionné). Elle permet de restaurer l’état antérieur, de
préférence d’abord dans une base séparée pour vérifier son contenu. Ne pas exécuter
un pg_restore destructif sur la base active sans avoir arrêté les écritures.

## Contrôles réalisés sur PostgreSQL

Aucun total quotidien >7,6 h, aucune date future/week-end, aucun écart de consommé,
aucune ventilation autre que deux spécialités à 100 %, aucune estimation hors
50–400 h, aucun pointage d’étude par un RP autre que son affectataire.

Le plan central renvoie 300 études non terminées et 540 cellules mensuelles, du
6 septembre 2026 au 30 juin 2027 : 290 cellules en dépassement, 250 avec de la marge.
Les sites ont des horizons volontairement différents pour créer des tensions et
des disponibilités. Une simulation de 200 h mécanique/hydraulique sur trois mois
permet de comparer les six sites.

Le provisionnement a révélé un défaut de la migration 0019 : nature était limitée
à 23 caractères, alors qu’Ingénierie de production en compte 24. La migration 0024
élargit cette colonne. Sa descente refuse de tronquer des valeurs existantes.

## Cas complémentaires possibles

Pour cette première recette, tous les pourcentages mensuels sont à 100 % et toutes
les études sont estimées/ventilées. Pour une seconde recette, prévoir séparément :
absences et temps partiels mensuels, étude sans estimation/ventilation, spécialité
sans capacité sur un site, contrôles hebdomadaires validés puis corrigés, utilisateurs
inactifs et cas de changement d’affectation. Ces cas n’ont pas été introduits ici
pour respecter le besoin de disponibilité à 100 % et disposer d’un jeu de référence
complet. Des dates de livraison effectives seraient nécessaires pour calculer le
respect réel des délais ; elles ne font pas partie du modèle actuel.
