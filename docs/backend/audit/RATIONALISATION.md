# Audit de rationalisation — Batch 11

## Conclusion et niveau de preuve

Une seule base métier SI Études et un seul schéma applicatif `public` sont déclarés.
Les migrations successives ne créent pas une base par batch. La base de tests, le
stockage d’identité Keycloak et la configuration pgAdmin ont des cycles de vie et
responsabilités distincts : leur fusion serait injustifiée et dangereuse pour les tests.

La duplication confirmée des spécialités requises et de leur ventilation est supprimée
par 0023 : `study_required_skills.percentage` devient la source unique. Les API gardent
leur représentation `skill_distribution` ; aucune double saisie n’est introduite.

L’inventaire [schema-declare.json](schema-declare.json) recense chaque table, colonne,
type, nullabilité, PK, FK, unicité, contrainte, index déclaré, référence dans le code
et opération de migration dans les deux sens. Il est reproductible avec :

```sh
cd backend
.venv/bin/python -m app.audit_schema --output ../docs/backend/audit/schema-declare.json
```

Il s’agit d’une analyse statique exhaustive des objets déclarés, pas de la preuve
qu’une instance PostgreSQL n’a pas d’objets supplémentaires. Les propriétaires réels,
volumétries, fréquences d’usage, index inutilisés et bases réellement déployées ne
sont pas connus ici. `make audit-db > /tmp/audit-instance.json` fournit l’inventaire
catalogue en lecture seule via Docker, sans ouvrir le port PostgreSQL. Le script
ne lit pas les valeurs métier individuelles : ses sondes de qualité retournent des
comptages. Il couvre schémas, tables, vues, vues matérialisées, séquences, fonctions,
procédures, triggers, partitions, types enum, contraintes, index, droits, RLS et
statistiques (avec date de remise à zéro). Il examine uniquement la base connectée ;
la liste des autres bases ne vaut pas audit de leur contenu.

## Évolution du modèle par migration

| Révisions / batch | Évolution | Situation cible |
|---|---|---|
| 0001 / 00 | Socle Alembic | Conservé |
| 0002 / 01 | Utilisateurs, RBAC, référentiels, audit | Conservés |
| 0003 / 02 | Études, affectations, compétences | Conservés |
| 0004 | Fusion bureaux/sites | Bureaux supprimés, sites source unique |
| 0005, 0007 | Priorités de parc, enum P0–P6 | Enum transverse conservée |
| 0006 / 03 | Pointages et heures consommées | Pointages source ; consommé agrégat maintenu |
| 0008 / 04 | Périodes et capacités en heures | Historique/compatibilité, pas fusion mensuelle |
| 0009 / 04 | Maquette mensuelle, plafond journalier, parts de compétences | Source courante de capacité |
| 0010, 0012 / 05 | Fusion puis restauration chef de section | Rôles effectifs conservés |
| 0011 | Contrôles hebdomadaires | Dernier contrôle + audit historique |
| 0013, 0014 / 06 | Réservations, versions, libérations | Conservées selon droits |
| 0015 / 07 | Contenu structuré, instantané, décisions | Versions métier et audit intentionnels |
| 0016, 0017 / 09 | Séparation ADMIN/central, droits locaux | Conservée |
| 0018, 0021 / 10 | Scénarios persistés puis supprimés | Comparaisons sans stockage |
| 0019, 0020 / 10 | Nature et ventilation JSON des études | Nature conservée ; ventilation normalisée en 0023 |
| 0022 / 11 | exports.read | ADMIN, pilote local et central |
| 0023 / 11 | Ventilation dans la table de liaison | Suppression du doublon JSON, garde d’intégrité différée |

L’historique SQL détaillé, notamment suppressions et rétrogradations, figure dans
`migration_history` de l’inventaire. Les migrations historiques restent immuables.

## Constats, risques et décisions

| Sujet | Preuve / distinction métier | Décision et trajectoire |
|---|---|---|
| Spécialités d’étude JSON et liaison | Même étude, mêmes UUID, mêmes écritures ; doublon synchronisé par service | Fusion appliquée en 0023 ; deux lignes à 100 % si ventilée, sinon pourcentages NULL |
| Capacités par période / mensuelles | Heures absolues d’une période contre taux d’un mois ; pas de conversion exacte sans plafond historique | Conserver historique ; ancien parcours à déprécier explicitement avant suppression, export avant toute purge |
| Users / user_profiles | Identité OIDC contre rôle/rattachement/capacité, relation 1:1 | Conserver séparation ; unifier uniquement la vue CSV |
| StudyAssignment / Study | Affectation courante avec acteur, section, date ; UUID technique conservé | Conserver ; aucune table historique distincte, audit pour changements |
| Site et section.site_id | Site d’étude répété pour scope, cohérence vérifiée en service | Dénormalisation utile mais risque d’écriture directe ; sonde de cohérence, futur FK composite après nettoyage |
| Consumed_hours / sum(pointages) | Agrégat réactualisé par service, utilisé dans nombreux calculs | Conserver à ce batch ; sonde d’écart fournie, pas de correction automatique sans vérifier imports/historique |
| Nature / is_rac / is_innovation | Classe principale contre indicateurs historiques potentiellement cumulatifs | Ne pas fusionner automatiquement ; nomenclature métier à clarifier avant conversion |
| Documents, versions, snapshots, audit | Entité courante, contenus à un indice, contexte figé, événements transverses | Copies intentionnelles ; aucune fusion ni suppression |
| Contrôle hebdo et audit | Dernier état contre succession de confirmations et empreintes | Conserver les deux temporalités |
| Unicité des pointages avec NULL | Unique(user,date,study,category) n’interdit pas deux entrées d’une même cible dans PostgreSQL | Signaler : service permet plusieurs saisies quotidiennes cumulées ; ne pas renforcer sans décision sur leur granularité |
| Contraintes SQL absentes des modèles | 0006 impose heures 0–24 et cible XOR, modèle ne les déclare pas | Écart de documentation ORM ; contraintes présentes en migration, à aligner lors d’un travail dédié |
| Max 2 spécialités personne / total ≤100 | Validation applicative, contraintes individuelles SQL seulement | Sonde fournie ; trigger différé possible après audit des historiques à >2 compétences |
| Total des parts d’étude | Ancien JSON sans FK ni total SQL | Corrigé : FK existantes + bornes + trigger de contrainte différé en 0023 |
| Index de FK | PostgreSQL ne crée pas systématiquement d’index sur FK ; PK composites couvrent seulement leur préfixe | Candidats : time_entries(study_id), study_assignments(responsible_id), user_profiles(site_id,section_id), document_versions(document_id) déjà couvert par unicité ; mesurer EXPLAIN/volumétrie avant ajout |
| Index audit | resource, resource_id, created_at distincts déclarés | Pas de suppression sur supposition ; comparer charge et plans réels avant composite |
| Schémas | public par défaut pour tout le métier | Garder monolithe/domaines Python ; multiplication des schémas non justifiée |
| Enums et textes | Priorité parc enum PostgreSQL ; nature enum texte contrainte ; statuts paramétrables | Différences justifiées par cycles de configuration ; dates ISO, heures Decimal, pourcentages 0–100 |
| Identifiant étude | UUID interne et référence unique métier | CSV primaire numero_etude ; conserver UUID pour reconstruire les FK, ne pas migrer toutes les PK |
| Audit / PII | Identité, courriel, commentaires, snapshots peuvent identifier des personnes | Export sous permission dédiée, no-store ; pas de secrets, audit technique exclu de l’export métier pour éviter fuites transverses |
| Couplage | Planning lit users/studies/time ; documents figent contexte étude ; dépendance Python reporting/workforce | Pas de cycle FK observé dans l’inventaire ; pas de découpage en services distribués |

Les noms de tables sont anglais snake_case, CSV métier français, identifiants UUID sauf
réservations documentaires séquentielles et codes de référentiels RBAC. Les différences
ne justifient pas un renommage massif. Toutes les unités sont explicitées dans le
manifeste et les colonnes enrichies ; un pourcentage de capacité n’est pas une heure.

## Migration appliquée et continuité

0022 est additive. 0023 effectue un contrôle préalable des JSON, copie les parts dans
la liaison puis retire le JSON. Les anciennes liaisons non ventilées restent intactes
avec percentage NULL. La contrainte différée permet de remplacer les deux lignes dans
une même transaction tout en refusant un état final partiel ou un total différent de
100. Aucun utilisateur ni étude n’est supprimé. La lecture API reste identique, avec
ordre stable par UUID des spécialités (l’ordre n’a pas de signification métier).

Le downgrade 0023 reconstruit le JSON à partir des parts et retire la colonne/trigger.
Le code ancien ne doit pas fonctionner avec le schéma nouveau : arrêter les écritures,
sauvegarder la base, appliquer les migrations puis démarrer ensemble le nouveau backend
et frontend. Ce changement nécessite une courte fenêtre coordonnée ; pas de promesse de
zéro interruption. Si un contrôle bloque, corriger explicitement les données avant reprise.

Trajectoire suivante : collecter l’inventaire réel, mesurer index et écarts de qualité,
valider chaque correction métier, préparer migrations additives et remédiations traçables,
retirer les anciens objets seulement après exports et période de compatibilité.
Aucune autre fusion n’est proposée sur la seule ressemblance des noms.

## Fiches de tous les objets courants

Les propriétaires ci-dessous sont des responsabilités fonctionnelles déduites du code,
pas des personnes nommées. Le propriétaire SQL réel est obtenu par --live.

| Table | Origine | Finalité / propriétaire fonctionnel | Producteurs et consommateurs / décision |
|---|---|---|---|
| `activity_categories` | 0006 | activités hors étude ; RP et contrôle local | Domaines : administration, exports, planning, time_tracking. Conserver. Usage réel non mesuré. |
| `audit_logs` | 0002 | événements et avant/après ; traçabilité transverse | Domaines : administration, exports. Conserver. Usage réel non mesuré. |
| `capacities` | 0008 | heures par période historiques ; pilotage local, consolidations centrales | Domaines : exports, planning. Conserver historique, déprécier les écritures après décision. Usage réel non mesuré. |
| `document_decisions` | 0015 | avis et validation ; RP / chef de section / pilote local | Domaines : documents, exports. Conserver. Usage réel non mesuré. |
| `document_numbers` | 0013 | réservation/libération ; RP / chef de section / pilote local | Domaines : documents, exports. Conserver. Usage réel non mesuré. |
| `document_types` | 0013 | types de livrables ; RP / chef de section / pilote local | Domaines : administration, documents, exports. Conserver. Usage réel non mesuré. |
| `document_versions` | 0013 | contenu et contexte à un indice ; RP / chef de section / pilote local | Domaines : documents, exports. Conserver. Usage réel non mesuré. |
| `monthly_capacities` | 0009 | disponibilités mensuelles ; pilotage local, consolidations centrales | Domaines : exports, planning. Conserver. Usage réel non mesuré. |
| `permissions` | 0002 | droits élémentaires ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : administration, documents, exports, studies, time_tracking, users. Conserver. Usage réel non mesuré. |
| `planning_periods` | 0008 | périodes historiques ; pilotage local, consolidations centrales | Domaines : exports, planning. Conserver historique, déprécier les écritures après décision. Usage réel non mesuré. |
| `role_permissions` | 0002 | attributions de droits ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : exports, users. Conserver. Usage réel non mesuré. |
| `roles` | 0002 | profils métier ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : documents, exports, planning, users. Conserver. Usage réel non mesuré. |
| `sections` | 0002 | sections d’un site ; ADMIN, référentiels territoriaux | Domaines : administration, documents, exports, planning, studies, users. Conserver. Usage réel non mesuré. |
| `sites` | 0002 | bureaux/sites ; ADMIN, référentiels territoriaux | Domaines : administration, documents, exports, planning, studies, users. Conserver. Usage réel non mesuré. |
| `skills` | 0002 | spécialités transverses ; pilotes et responsables de projet | Domaines : administration, exports, planning, studies, users. Conserver. Usage réel non mesuré. |
| `studies` | 0003 | besoin et suivi courant ; RP / chef de section / pilote local | Domaines : administration, documents, exports, planning, studies, time_tracking. Conserver. Usage réel non mesuré. |
| `study_assignments` | 0003 | affectation courante ; pilotes et responsables de projet | Domaines : exports, planning, studies, time_tracking. Conserver. Usage réel non mesuré. |
| `study_documents` | 0013 | document lié à une étude ; RP / chef de section / pilote local | Domaines : administration, documents, exports. Conserver. Usage réel non mesuré. |
| `study_priorities` | 0003 | niveaux de priorité ; pilotes et responsables de projet | Domaines : exports, planning, studies, time_tracking. Conserver. Usage réel non mesuré. |
| `study_required_skills` | 0003 | besoin de compétences et ventilation unique ; pilotes et responsables de projet | Domaines : exports, studies. Normalisé en 0023. Usage réel non mesuré. |
| `study_statuses` | 0003 | états paramétrables ; pilotes et responsables de projet | Domaines : exports, planning, studies, time_tracking. Conserver. Usage réel non mesuré. |
| `time_entries` | 0006 | saisies d’activité ; RP et contrôle local | Domaines : exports, planning, time_tracking. Conserver. Usage réel non mesuré. |
| `user_profiles` | 0002 | profil et rattachement courant ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : administration, exports, planning, studies, users. Conserver. Usage réel non mesuré. |
| `user_skills` | 0002 | compétences et parts capacitaires des personnes ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : administration, exports, studies, users. Conserver. Usage réel non mesuré. |
| `users` | 0002 | identités OIDC ; ADMIN (identité, rôles) / pilotes locaux (capacité) | Domaines : administration, documents, exports, planning, studies, time_tracking, users. Conserver. Usage réel non mesuré. |
| `vehicle_parks` | 0002 | parcs et priorité ; ADMIN, parc transverse | Domaines : administration, exports, planning, time_tracking. Conserver. Usage réel non mesuré. |
| `weekly_time_reviews` | 0011 | dernier contrôle par semaine ; pilotage local, consolidations centrales | Domaines : exports, planning. Conserver. Usage réel non mesuré. |

Les FK sortantes et PK de chaque objet figurent dans l’inventaire JSON ; les relations
entrantes se reconstruisent en recherchant leur nom dans les cibles `references`.
Colonnes techniques : UUID, dates timezone et acteurs selon objet ; écarts de convention
(version documentaire entière, numéros identity, clés composites de capacité) justifiés
par la granularité. Pour les vues, partitions et routines absentes du déclaré, seule
la collecte catalogue peut confirmer leur absence réelle.
