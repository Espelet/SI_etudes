# Cycle de vie unique des études

Décision utilisateur : conserver Bloquée avec explication obligatoire par le
pilote local. Les études déjà planifiées sont réputées validées par le central.

Statut opérationnel, par ordre de décision :

- Terminée : décision du pilote local, état final.
- Bloquée : décision du pilote local avec motif, prioritaire sur les dépassements.
- Ouvert : aucune validation centrale.
- À planifier : validée mais estimation ou fin planifiée manquante.
- À replanifier : plan complet et consommé strictement supérieur à l’estimation,
  ou date courante strictement postérieure à la fin planifiée.
- En cours : validée, planifiée et sans dépassement.

Le RP affecté planifie/replanifie uniquement une étude validée, non bloquée et non
terminée. Une replanification qui laisse un dépassement reste À replanifier.
La levée du blocage recalcule l’état ; le motif précédent reste dans l’audit.
Validation centrale, blocage, correction du motif, déblocage et clôture sont des
actions explicites auditées. Le chef de section conserve la planification de ses
études, mais blocage et clôture sont réservés au pilote local (admin en test inclus).

Le statut n’est plus choisi à la création ni modifiable par le PUT général. Il est
calculé côté serveur à chaque consultation à partir des faits PostgreSQL ; aucune
tâche quotidienne n’est nécessaire. Les références d’état persistées conservent les
décisions explicites ; les dépassements de temps sont calculés. Le CSV lisible ajoute
`statut_effectif` en complément du référentiel persisté. Les filtres et portefeuilles
utilisent le statut effectif. Les indicateurs redondants de retard sont retirés du
sélecteur de statut ; les données de charge et de calendrier restent consultables.

Migration 0026 : validated_at, block_reason, deux références À planifier/À replanifier.
Reprise des plans existants, conservation des clôtures et blocages, motif historique
« Blocage antérieur : motif à compléter » sans invention de cause, trace d’audit de
la reprise. Le downgrade retire ces données nouvelles : réservé à la base de test.

Recette : création → validation centrale → planification RP → dépassement →
replanification ; blocage sans motif refusé, motif visible dans la fiche, déblocage
recalculé, clôture locale et impossibilité de replanifier une étude terminée.
