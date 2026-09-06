# Modèle de données

## Batch 00
Aucune table métier. Base déclarative SQLAlchemy commune, sans modèle concret.
La révision Alembic 0001 est volontairement vide et réversible. Alembic gère sa
seule table technique alembic_version. Ne pas appeler metadata.create_all au démarrage.

Le schéma de réponse de santé contient status : ok ou unavailable.
Ce schéma Pydantic ne représente pas une entité persistée.

## Référentiels et études

Les sites constituent le périmètre de rattachement des sections. Un bureau
d’études n’est pas une entité distincte : il se confond avec son site dans le
contexte SMITer. Les profils utilisateur et les études se rattachent donc à un
site et, lorsque nécessaire, à une section de ce site.

PostgreSQL conserve les référentiels, les études, leurs liens et la traçabilité.

## Batch 04

`planning_periods` : UUID, libellé, dates de début/fin inclusives (fin ≥ début).
Le service interdit les chevauchements sous le verrou commun des écritures.
`capacities` : UUID, période, utilisateur, heures ≥ 0 ; unicité (période, utilisateur).
Les mutations sont tracées dans les journaux d’audit existants.
Le statut `BLOQUEE` complète les statuts d’étude ; les charges et indicateurs sont
calculés à partir des études et pointages, sans copie persistée.
Voir [les règles du batch 04](BATCH_04.md).

## Évolution du pilotage et de la maquette mensuelle (0009)

`user_profiles.daily_hours` est le plafond total de pointage journalier, de 0 à
24 h, initialisé à 7,6 h. `monthly_capacities` associe un utilisateur et un premier
jour de mois à un pourcentage de disponibilité entre 0 et 100 ; le couple constitue
la clé primaire. Un mois absent signifie 100 %.
`user_skills.percentage` attribue une part de capacité à une spécialité. Les écritures
métier acceptent deux spécialités maximum, distinctes, pour un total ≤ 100 %.
Les liens historiques sont conservés à 0 %, sans inventer leur répartition.
Les anciens profils avec plus de deux spécialités restent lisibles ; une édition
exige de ramener leur nombre à deux. L'administration conserve les pourcentages
des spécialités maintenues lorsqu'elle modifie un profil.

Les anciennes périodes et capacités enregistrées restent conservées pour
compatibilité. Les nouveaux écrans ne les utilisent plus et les consultations
n'écrivent aucune période en base.

## Batch 05

La migration 0010 fusionne `CHEF_BE` et `CHEF_SECTION` dans `PILOTE_LOCAL` et
consigne les conversions dans `audit_logs` (`role_merged`). Aucun compte n’est
supprimé et les rattachements sont conservés. Les recommandations sont calculées
à la demande, sans table supplémentaire. La confirmation met à jour
`study_assignments` et la section de l’étude, avec une trace `assigned` contenant
les valeurs avant/après, le motif, le score et l’empreinte du calcul confirmé.
