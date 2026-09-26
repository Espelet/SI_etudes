# ADR 0010 — Super Client et suivi externe transversal

Décision utilisateur : les huit propositions du batch 13 sont retenues. Le Super
Client consulte tous les organismes actifs, sur les études non terminées liées
à un organisme. Il reste lecteur, sans dépôt ni accès aux études internes.

Réutilisation de la projection Client, enrichie de l’organisme et de diagnostics
sur statut/échéance publique. Aucun site, acteur interne, charge ni commentaire
interne n’est sérialisé. Les études terminées sont exclues même par identifiant.
L’habilitation est administrée par ADMIN ; le profil ne porte aucun rattachement
site, section, spécialité ou organisme unique. La migration 0030 ajoute le rôle
et ses seules permissions users.self, client.transverse et client.export.

Le mode test ADMIN réutilise les droits effectifs SUPER_CLIENT, sans héritage
de ses permissions internes. CSV externe distinct de l’export complet des pilotes.
Les sélections CSV/revue sont revérifiées au moment de la demande ; une sélection
périmée est refusée dans son ensemble. La revue ne persiste pas de données métier.
Les impressions et CSV doivent être régénérés pour refléter une modification.

Le jeu fictif comporte cinq organismes et des comptes métier dédiés. Une commande
de développement audite la redistribution des études, sans modifier plans, heures,
références ou sites. Les études rattachées à des organismes non fictifs sont ignorées.
Les identités OIDC ne sont pas créées par une migration ni dotées de mots de passe.

Voir BATCH_13.md pour fonctions, tests, procédure et limites de volumétrie.
