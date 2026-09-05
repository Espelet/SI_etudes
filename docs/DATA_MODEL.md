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
