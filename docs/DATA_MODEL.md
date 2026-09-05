# Modèle de données

## Batch 00
Aucune table métier. Base déclarative SQLAlchemy commune, sans modèle concret.
La révision Alembic 0001 est volontairement vide et réversible. Alembic gère sa
seule table technique alembic_version. Ne pas appeler metadata.create_all au démarrage.

Le schéma de réponse de santé contient status : ok ou unavailable.
Ce schéma Pydantic ne représente pas une entité persistée.

## Batches suivants
Les entités sont introduites selon docs/ROADMAP.md, avec leurs migrations et tests.
PostgreSQL conserve les données structurées, leurs liens et la traçabilité.
Les règles détaillées des entités futures restent à définir dans leur batch.
