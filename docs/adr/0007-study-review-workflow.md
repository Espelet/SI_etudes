# Cycle des propositions et validations d’étude

Décision utilisateur du 8 septembre 2026, remplaçant les transitions immédiates de
l’ADR 0006. Création → Ouvert ; validation centrale → À planifier ; affectation
locale à une section puis à un RP ; proposition RP → validation chef de section
puis pilote local → En cours. Le plan proposé ne remplace le plan courant qu’à la
validation locale. Une proposition de replanification conserve le plan précédent
pour les projections jusqu’à sa validation et marque À replanifier.

L’indice initial est A. Chaque replanification validée augmente l’indice (B, C,
… Z, AA). Un refus ne consomme pas d’indice ; la proposition porte l’indice cible.
Le commentaire de replanification est obligatoire. Les charges proposées doivent
couvrir le consommé et les échéances ne peuvent être déjà dépassées à la validation.

Le RP affecté propose un blocage avec commentaire ; seul le chef de section le
rend effectif. La levée peut être proposée selon le même circuit (la levée locale
historique reste possible via l’API). Le RP propose la clôture ; le chef de section
puis le pilote local la rendent effective. Une étude terminée sort des projections.
Les propositions, refus motivés, décisions, auteurs et dates sont conservés.
Le chef de section agit dans sa section ; le pilote local dans son site. La double
casquette chef de section/RP reste applicable ; la validation locale demeure requise.
ADMIN peut tester les étapes ; le mode profil conserve les restrictions du profil.

Le central change le site depuis la fiche : affectation supprimée, plan courant
retiré, passage direct à À planifier et nouveau circuit local, sans nouvelle validation centrale.
L’historique, les pointages et l’indice sont conservés ; les demandes pendantes sont
annulées explicitement par le transfert. L’édition générale ne permet pas de contourner
cette action. Aucun transfert ne peut être déclenché par la simulation.

Migration 0027 : planning_index, replan_required et workflow_history JSONB sur studies.
Les instantanés des demandes et leurs décisions sont conservés dans PostgreSQL ;
l’audit des changements complète cet historique. Verrou d’écriture commun, contrôle
backend des actions autorisées, identifiant de demande pour refuser une décision
périmée. Les anciens plans sont conservés comme historiques, sans reconstruire de
validations nominatives inexistantes. Le downgrade retire ce nouvel historique.

Recette : circuit initial, refus d’une validation locale prématurée, replanification
commentée et indice B, blocage validé, clôture en deux étapes, transfert et perte
d’accès de l’ancien RP, affectation section seule puis RP, migration aller-retour.
