# Priorités des parcs en énumération Python

## Décision

Les priorités de parc sont définies par `VehicleParkPriority` dans
`backend/app/modules/vehicle_parks/models.py`. Elles sont stockées dans la
colonne PostgreSQL `vehicle_parks.priority` sous forme d’énumération.

## Conséquences

Le référentiel persistant de priorités de parc et ses routes d’administration
sont supprimés. Pour faire évoluer les valeurs, modifier l’énumération puis
créer une migration Alembic qui met à jour le type PostgreSQL et les données.

La migration 0005 reprend les valeurs `P0`, `P1` et `P2`. Toute ancienne valeur
différente est reprise en `P1` afin de préserver un niveau de priorité valide.
