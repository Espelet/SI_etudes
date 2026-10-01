# Sites et bureaux d’études

## Décision

Le référentiel `Bureaux d’études` est supprimé. Dans le contexte du SI Études, un
site représente aussi le périmètre fonctionnel du bureau d’études. Les sections
sont donc rattachées directement à un site.

## Conséquences

Les utilisateurs, les études et les contrôles de cohérence utilisent le couple
site / section. Le rôle `CHEF_BE` est conservé : il décrit une responsabilité,
pas une entité de rattachement distincte.

La migration 0004 reporte les sections existantes vers le site de leur bureau,
puis retire les colonnes et la table devenues redondantes.
