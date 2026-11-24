# ADR 0009 — Nature unique et création commune

Décision utilisateur : rendre la nature obligatoire à la création pour tous les
profils habilités, Client compris, et supprimer les paramètres RAC/Innovation.

La liste des six natures existantes reste inchangée. RAC, Innovation/MCO-T et
Innovation/Hors MCO-T restent donc des natures ; les deux indicateurs booléens
indépendants disparaissent des modèles, API, filtres, exports et écrans courants.
Le Client dépose cette qualification ; le central peut la confirmer ou la corriger
lors de la validation. Les droits de création et de consultation ne changent pas.

Migration 0029 : archiver les anciennes valeurs dans l’audit puis retirer les deux
colonnes. Aucune nature existante n’est écrasée. Les études historiques sans nature
restent à qualifier ; le booléen Innovation ne suffit pas à déterminer un sous-type.
Les journaux et instantanés documentaires historiques ne sont pas réécrits.
Le downgrade restaure les valeurs archivées ; il dérive celles des nouvelles études
depuis leur nature. Il ne recrée pas les options dans le code applicatif courant.

Le tableau partagé ouvre un menu unique de filtre et de tri au clic sur chaque
en-tête. Les multisorts et multifiltres sont conservés. Les profils internes et le
détail de la carte de chaleur suivent l’ordre Statut, Étude, Parc, Nature, Priorité,
Échéance, Charge, Site, Spécialités ; le Client ne reçoit que les colonnes externes.

Recette : créations interne/Client avec nature obligatoire, rejet des booléens,
confirmation centrale, migration aller-retour et conservation des valeurs audit,
menus de tri cumulé, filtres temporels, liste d’études d’une cellule du plan.
