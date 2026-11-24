# ADR 0008 — Dépôt Client et publication de l’échéance

Décisions utilisateur du 25 septembre 2026, mises en œuvre au batch 12.

## Parcours

Le Client dépose une étude sans site : titre, besoin, parc obligatoire, priorité de l’étude et code budgétaire obligatoires,
bénéficiaire, contact technique et date souhaitée. Il consulte toutes les études
de son organisme. L’authentification OIDC existante est conservée.

Le dépôt crée une étude Ouvert avec référence automatique AAAA-MM-XXXX. Le site est temporairement NULL ; les champs internes non qualifiés restent
vides. La date de dépôt sert de début provisoire, remplacé par le central lors de
la qualification. Aucun site ou niveau de priorité fictif n’est attribué.
La demande apparaît directement dans le portefeuille central, y compris sans site, hors des calculs de charge.
La priorité et le budget saisis sont conservés. Depuis la fiche du portefeuille, l’onglet « Validation de l’étude » ouvre après clic sur
« Valider l’étude » le choix du site et de la nature. La confirmation enregistre
ces valeurs et la validation centrale dans une même transaction auditée ;
l’étude devient « À planifier ». La saisie des autres champs internes n’est
pas imposée dans ce parcours. L’ancienne route d’orientation reste compatible.

## Validation et communication

Le RP propose l’échéance. Le chef de section puis le pilote local valident selon
l’ADR 0007. À l’accord final, la fin approuvée devient automatiquement l’échéance
communiquée au Client, dans la même transaction. Une proposition en attente ou
refusée ne modifie pas l’engagement visible.

Un champ facultatif « Commentaire destiné au Client » est séparé du commentaire
interne ; les valideurs le voient avec la proposition. Il est publié avec le plan
approuvé. Commentaires internes, motifs de blocage, charges, pointages, capacités,
indices et identités des valideurs sont exclus des réponses Client.
« Transmis » signifie disponible dans le portail, sans notification électronique.
La dernière échéance communiquée reste visible pendant une replanification ou
après un transfert, avec mention de réexamen, jusqu’à validation du nouveau plan.
Un transfert de site ne change pas l’organisme.

## Habilitations et reprise

ADMIN administre les organismes et rattache les comptes Client, un organisme par
compte. La désactivation d’un organisme retire l’accès à ses membres. Aucun droit
de pilote n’est hérité. Les accès directs sont contrôlés côté serveur.

Les études historiques ne sont jamais rattachées par comparaison du champ texte
client. ADMIN confirme explicitement le rattachement d’une étude sans organisme.
Cela ne publie ni ancien commentaire interne ni ancienne date planifiée.
Le changement d’organisme d’une étude déjà rattachée n’est pas proposé.

En développement, le mode de test ADMIN utilise l’organisme fictif DEMO_CLIENT,
préparé par le bouton de démonstration, sans modifier le profil réel.
Aucun compte ni mot de passe n’est créé par la migration.

## Persistance et limites

Migration 0028 : client_organizations, client_communications, organization_id sur
studies et user_profiles, communicated_end_date, rôle CLIENT et client.portal.
Les exports internes autorisés incluent les nouvelles données structurées ;
le Client ne reçoit aucun droit d’export ou de documentation.

Le retour à 0027 exige l’orientation des demandes et la résolution des comptes
CLIENT existants. Il supprime les données Client : réserver ce retour à une base
de test après sauvegarde, sans déclassement automatique de compte.

Refus/retrait, compléments, pièces jointes, notifications, réception contractuelle
et export Client restent hors lot. Une demande non retenue peut rester Ouvert ;
aucun statut de rejet n’est inventé. Volumétrie et conservation restent à définir
avant production.
