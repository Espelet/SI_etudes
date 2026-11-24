# Batch 03 — Pointage et espace RP

Le profil disposant de `time_entries.manage` accède au portefeuille, au formulaire
de pointage et à son historique depuis l’espace connecté. Les fiches présentent
le parc, la priorité, les charges et les échéances. La proportion de charge
consommée est affichée comme telle : elle ne mesure pas l’avancement technique.

Les pointages ciblent exclusivement une étude affectée à l’utilisateur ou une
catégorie active. Les corrections sont autorisées sur ses propres pointages,
sans fenêtre temporelle imposée dans ce batch. Les dates futures et les totaux
quotidiens supérieurs à 24 heures sont refusés. Les mutations sont sérialisées
avec les changements de profil et d’affectation. Les charges sont recalculées
et l’historique avant/après est enregistré dans la même transaction.

Les catégories hors étude sont administrables dans Référentiels et parcs.
La répartition de l’activité porte sur tout l’historique personnel.
Les alertes portent sur les dépassements de charge et les dates planifiées
dépassées pour les études non terminées. Une projection capacitaire dépend du
batch 04 ; elle n’est pas calculée ici.

Le sélecteur de rôle de développement conserve l’identité réelle. L’administrateur
peut tester les pointages hors étude immédiatement ; son portefeuille reste vide
si aucune étude ne lui est affectée. Un portefeuille RP existant nécessite une
connexion avec l’identité de ce responsable.

Validation : tests PostgreSQL de création/correction, recalcul de charge, droits,
exclusivité de la cible et limite quotidienne ; test frontend d’affichage RP.
