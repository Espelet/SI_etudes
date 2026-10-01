# Documentation du SI Études

## Sources communes

Lire d'abord les [règles du dépôt](../AGENTS.md), le [CDCF](CDCF.md), la
[roadmap](ROADMAP.md), l'[architecture](ARCHITECTURE.md), le
[modèle de données](DATA_MODEL.md), les [permissions](PERMISSIONS.md) et les
[décisions](adr/). Les [CDCF par profil](CDCF_PROFILS/README.md) servent à
préparer les ateliers métier. Les fiches [batch](BATCH_13.md) consignent la
livraison de chaque incrément. La [stack](STACK_TECHNIQUE.md), le
[guide de maintenance](CODE_MAINTENANCE.md) et son
[audit](AUDIT_MAINTENABILITE.md) concernent les deux applications.

## Par domaine

| Dossier | Contenu | Autorité |
|---|---|---|
| [Front](front/README.md) | Méthode de conception, parcours, wireframes, règles DSFR, maquettes à valider, inventaires et audits d'interface | Décrit la présentation et les interactions ; ne confère aucun droit |
| [Back](backend/README.md) | Jeu de données fictif, audit du schéma et rationalisation technique | Décrit l'implémentation et ses limites ; les règles métier sont dans les sources communes |

Un document historique déplacé conserve son nom et son contenu. Les nouvelles
fiches de conception distinguent les décisions déjà prises, ce qui existe dans
le POC et ce qui demande encore un atelier ou une validation.
