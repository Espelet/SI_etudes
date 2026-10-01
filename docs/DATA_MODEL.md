# Modèle de données

## Correction 0027 — propositions et validations d’étude

Le cycle RP → chef de section → pilote local, les indices de replanification,
les blocages proposés par le RP et le transfert central avec reprise du circuit
remplacent les transitions immédiates décrites historiquement ci-dessous.
Voir [ADR 0007](adr/0007-study-review-workflow.md) pour les règles et la recette.


## Correction 0026 — cycle de vie

Validation centrale (`validated_at`), motif de blocage (`block_reason`) et références
À planifier / À replanifier. Le statut effectif est calculé à partir des décisions,
du plan, du consommé et de la date courante. Reprise auditée des plans existants.
Voir [ADR 0006](adr/0006-study-lifecycle.md).

## Correction 0025 — étude avant affectation

`studies.section_id` est nullable ; l’absence de `study_assignments` désigne une
étude à affecter. Site et besoin restent obligatoires. Le reste à charge demeure
inconnu jusqu’à estimation par le RP. `study_reference_counters` contient un
compteur transactionnel par mois, utilisé pour les références AAAA-MM-XXXX.
Les références historiques ne sont pas réécrites. Voir [ADR 0005](adr/0005-study-intake.md).

## Batch 00
Aucune table métier. Base déclarative SQLAlchemy commune, sans modèle concret.
La révision Alembic 0001 est volontairement vide et réversible. Alembic gère sa
seule table technique alembic_version. Ne pas appeler metadata.create_all au démarrage.

Le schéma de réponse de santé contient status : ok ou unavailable.
Ce schéma Pydantic ne représente pas une entité persistée.

## Référentiels et études

Les sites constituent le périmètre de rattachement des sections. Un bureau
d’études n’est pas une entité distincte : il se confond avec son site dans le
contexte du SI Études. Les profils utilisateur et les études se rattachent donc à un
site et, lorsque nécessaire, à une section de ce site.

PostgreSQL conserve les référentiels, les études, leurs liens et la traçabilité.

## Batch 04

`planning_periods` : UUID, libellé, dates de début/fin inclusives (fin ≥ début).
Le service interdit les chevauchements sous le verrou commun des écritures.
`capacities` : UUID, période, utilisateur, heures ≥ 0 ; unicité (période, utilisateur).
Les mutations sont tracées dans les journaux d’audit existants.
Le statut `BLOQUEE` complète les statuts d’étude ; les charges et indicateurs sont
calculés à partir des études et pointages, sans copie persistée.
Voir [les règles du batch 04](BATCH_04.md).

## Évolution du pilotage et de la maquette mensuelle (0009)

`user_profiles.daily_hours` est le plafond total de pointage journalier, de 0 à
24 h, initialisé à 7,6 h. `monthly_capacities` associe un utilisateur et un premier
jour de mois à un pourcentage de disponibilité entre 0 et 100 ; le couple constitue
la clé primaire. Un mois absent signifie 100 %.
`user_skills.percentage` attribue une part de capacité à une spécialité. Les écritures
métier acceptent deux spécialités maximum, distinctes, pour un total ≤ 100 %.
Les liens historiques sont conservés à 0 %, sans inventer leur répartition.
Les anciens profils avec plus de deux spécialités restent lisibles ; une édition
exige de ramener leur nombre à deux. L'administration conserve les pourcentages
des spécialités maintenues lorsqu'elle modifie un profil.

Les anciennes périodes et capacités enregistrées restent conservées pour
compatibilité. Les nouveaux écrans ne les utilisent plus et les consultations
n'écrivent aucune période en base.

## Batch 05

La migration 0010 fusionne `CHEF_BE` et `CHEF_SECTION` dans `PILOTE_LOCAL` et
consigne les conversions dans `audit_logs` (`role_merged`). Aucun compte n’est
supprimé et les rattachements sont conservés. Les recommandations sont calculées
à la demande, sans table supplémentaire. La confirmation met à jour
`study_assignments` et la section de l’étude, avec une trace `assigned` contenant
les valeurs avant/après, le motif, le score et l’empreinte du calcul confirmé.

Évolution du parcours des batches 04/05 : les besoins simulés ne sont pas
persistés. La création explicite réutilise StudyWrite et l’affectation initiale,
sans nouvelle table. La priorité du parc saisie dans le simulateur est une
hypothèse ; l’étude créée reste liée à la priorité du parc dans le référentiel.

## Contrôle hebdomadaire (0011)

`weekly_time_reviews` : clé (user_id, week), lundi obligatoire ; empreinte des
pointages, reviewer_id, reviewed_at et observation. La ligne représente le dernier
contrôle. `audit_logs` conserve chaque confirmation (`weekly_reviewed`, objet
`weekly-time-reviews`) et les pointages examinés. Un contrôle devient obsolète
lorsque l’empreinte recalculée diffère ; les données du contrôle précédent sont
conservées jusqu’à confirmation suivante et restent présentes dans l’audit.

La migration 0012 rétablit CHEF_SECTION et les permissions cumulées RP/pilote
local, sans changer automatiquement les profils existants. Un chef de section
doit disposer d’un site et d’une section cohérents. Aucun nouveau modèle métier.

## Batch 06 (0013)

DocumentType est un référentiel paramétrable. DocumentNumber porte l’identité
PostgreSQL unique et la trace de réservation. StudyDocument lie le numéro
(unique), l’étude et le type. DocumentVersion conserve un titre, une description,
un motif, un auteur et une date ; unicité (document_id, version), version > 0.
Le numéro présenté est dérivé de l’identité (`DOC-` + numéro sur 8 chiffres minimum).
Aucune version n’est réécrite. Les événements document_reserved et
document_versioned sont conservés dans audit_logs.

Migration 0014 : document_numbers.released_at (date nullable) et release_reason
(motif nullable). Les numéros existants restent réservés. Les libérations sont
historisées dans audit_logs, sans suppression des versions ni réutilisation
du numéro. Nouvelle permission documents.read pour RP, chef et pilote local ;
documents.manage réservée aux RP et chefs.

## Batch 07 (0015)

DocumentVersion ajoute content (JSONB structuré), study_snapshot (contexte figé)
et status. DocumentDecision conserve chaque décision avec step unique positif
par version, acteur, nom, date, action, états et commentaire. Voir BATCH_07.md.

## Correction — Sauvegarde des brouillons

Le dernier brouillon peut être enregistré sans changer son indice via
PUT `/documents/{id}/versions/{version_id}/draft`. Le contenu incomplet est accepté
en brouillon ; les opérations et contrôles doivent être complétés pour soumettre.
Chaque sauvegarde est historisée avec les valeurs avant/après. Une empreinte
obligatoire protège sauvegarde et soumission contre les modifications concurrentes.
Après soumission, le contenu reste figé. Une nouvelle version explicite reprend
le titre et la description de la création ; les motifs sont générés côté serveur.
Aucune migration nécessaire : les données existantes sont conservées.

## Batch 09 — Migration 0016

Création du rôle ADMIN et de steering.central ; transfert historisé des profils
PILOTE_CENTRAL existants vers ADMIN, puis retrait des permissions administratives
du rôle PILOTE_CENTRAL. Pas de nouvelle table métier : consolidations à la demande.

Migration 0017 : permissions locales distinctes pour revue hebdomadaire et aide
à l’affectation ; retrait de workforce.manage du pilote central. Aucune table
ou donnée métier modifiée.

## Batch 10 — comparaison sans stockage (0021)

La table central_scenarios introduite en 0018 est supprimée en 0021. Les historiques
d’audit restent conservés. Les nouvelles comparaisons de sites sont calculées en
mémoire ; aucune table ni révision de scénario n’est utilisée.

Complément batch 10 (0019) : studies.nature, nature principale nullable contrainte à
RAC, ETO, Ingénierie de production, Innovation/MCO-T, Innovation/Hors MCO-T ou
Expertise technique. NULL signifie À qualifier. Pas de reprise automatique des
anciens indicateurs RAC/innovation à cette étape ; leur retrait ultérieur est décrit en migration 0029.

Migration 0020 : studies.skill_distribution (JSONB, liste vide par défaut) conserve
les deux couples skill_id/percentage de la ventilation. L’API impose deux spécialités
distinctes et un total exact de 100 %. La transaction met aussi à jour
study_required_skills ; les mises à jour générales refusent une liste incohérente.
La charge par spécialité est calculée, jamais persistée séparément du reste à charge.

## Batch 11 — rationalisation (0023)

study_required_skills.percentage devient la source de la ventilation, nullable pour les
études non ventilées. Le JSON studies.skill_distribution est repris puis supprimé.
La réponse API conserve ce champ reconstruit ; aucun changement de référence/UUID.
FK existantes, bornes 0–100 et trigger différé study_distribution_complete garantissent
le total 100 et deux lignes si ventilée. Le downgrade reconstruit le JSON.
Voir l'[audit de rationalisation](backend/audit/RATIONALISATION.md) et
l'[inventaire déclaré](backend/audit/schema-declare.json) pour l'inventaire complet.

## Batch 12 — migration 0028

`client_organizations` reprend les colonnes de référentiel (id, code unique, label,
is_active). `user_profiles.organization_id` rattache un compte CLIENT à un organisme ;
`studies.organization_id` identifie le portefeuille. Les deux liens sont indexés.
`studies.communicated_end_date` conserve la dernière fin approuvée communiquée.
`client_communications` conserve study_id, author_id, comment et published_at.
Les auteurs restent internes ; le Client reçoit seulement texte et date de publication.

Le site reste nullable avant orientation centrale ; aucun site fictif. La priorité est nullable pour les données historiques, mais obligatoire pour tout nouveau dépôt Client, comme le code budgétaire.
Le champ texte client ne détermine aucun droit. La migration ne rattache pas les
études existantes et ne publie pas leurs anciennes échéances. Le transfert de site
ne change pas l’organisme. Voir [ADR 0008](adr/0008-client-portal.md).


## Classification unique — migration 0029

`studies.nature` est la seule classification métier. Toute création interne ou
Client impose l’une des six natures existantes. Les lectures historiques peuvent
rester à qualifier ; aucune nature ni sous-catégorie Innovation n’est inventée.
Les colonnes `is_rac` et `is_innovation` sont supprimées après archivage de leurs
valeurs dans `audit_logs` (action `study_classification_retired`). Les API,
exports courants, formulaires, filtres et restitutions ne les utilisent plus.
Les anciens instantanés documentaires et journaux sont conservés sans réécriture.
Le downgrade restaure les valeurs archivées ; pour les nouvelles études il les
dérive de la nature. Le pilote central peut confirmer ou corriger la nature au
moment de la validation, sans nouvelle saisie obligatoire si elle est déjà connue.

## Batch 13 — migration 0030

Ajout du rôle SUPER_CLIENT et de deux permissions (client.transverse, client.export),
sans table métier ni doublon de donnée. La revue est calculée à la demande, datée
et non persistée. L’export externe est audité. Un downgrade refuse de supprimer
le rôle tant que des profils lui sont rattachés : réaffectation explicite requise.
