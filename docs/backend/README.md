# Documentation backend

Les contrats métier communs restent dans le [CDCF](../CDCF.md), la
[roadmap](../ROADMAP.md), l'[architecture](../ARCHITECTURE.md), le
[modèle de données](../DATA_MODEL.md), les [permissions](../PERMISSIONS.md),
les [ADR](../adr/) et les fiches batch à la racine de `docs`.

- [Jeu de travail automobile](JEU_TRAVAIL_AUTOMOBILE.md) : génération et limites
  des données fictives utilisées pour le pilotage.
- [Audit de rationalisation du schéma](audit/RATIONALISATION.md) et
  [inventaire déclaré](audit/schema-declare.json) : état technique du batch 11.

Le backend FastAPI contrôle les permissions, les périmètres et les calculs.
Les documents [frontend](../front/README.md) décrivent leur restitution, sans
redéfinir ces règles.
