# Profils, tâches et écrans du POC

Cet inventaire classe les demandes faites au frontend depuis le début du
projet. Les [CDCF par profil](../CDCF_PROFILS/README.md) décrivent la cible
métier ; les [permissions](../PERMISSIONS.md) restent l'autorité pour les
droits. Les vues communes utilisent notamment `StudyList`, `StudyForm`,
`StudyOverview`, `ReportWorkspace` et les composants de `studyViews/config.ts`.
Cette réutilisation garde une expérience proche pour les tâches semblables,
avec des colonnes, des actions et des données propres à chaque profil.

| Profil | Décisions et tâches dans l'interface | Écrans du POC et source | Particularité à préserver |
|---|---|---|---|
| [Pilote central](pilote-central/README.md) | Qualifier et orienter les demandes, comparer les sites, diagnostiquer les surcharges, simuler un accueil, exporter | Pilotage : portefeuille / plan / indicateur ; fiche ; simulation par site ; exports | Tous sites dans son droit métier ; pas d'équipe/capacités, de contrôle hebdomadaire ni de détail documentaire |
| [Pilote local](../CDCF_PROFILS/03_PILOTE_LOCAL.md) | Affecter section et RP, valider les plans et clôtures, gérer capacité des personnes, contrôler les pointages, lire le plan local | Portefeuille, plan, équipe et capacités, contrôle hebdomadaire, aide à l'affectation, exports ; [règles centrales et locales](FRONT_PILOTE_CENTRAL.md) | Filtrer seulement son site, ses sections et ses RP ; capacité mensuelle et plafond journalier par personne |
| [Chef de section](../CDCF_PROFILS/02_CHEF_SECTION.md) | Travailler sur ses études comme RP ; piloter et valider celles de sa section | Mes études et pointages, portefeuille/plan de section, contrôle hebdomadaire, documents | Même interaction de pilotage local dans la seule section ; aucun onglet Équipe et capacités |
| [Responsable de projet](../CDCF_PROFILS/01_RESPONSABLE_PROJET.md) | Planifier/replanifier, pointer, signaler un blocage, terminer et rédiger | [Espace RP](FRONT_RESPONSABLE_PROJET.md) : portefeuille personnel, fiche, pointage hebdomadaire cinq jours, documents | Études affectées ; le formulaire de plan et les demandes contextuelles sont dans la fiche |
| [Client](../CDCF_PROFILS/07_CLIENT_CIBLE.md) | Déposer le besoin puis suivre les études de son organisme | Formulaire partagé, portefeuille partagé, fiche externe | Parc, nature, priorité et budget au dépôt ; statut, échéance communiquée et commentaires destinés au Client au suivi ; pas de site, charge ni commentaire interne dans la réponse externe |
| [Super Client](../BATCH_13.md) | Lire le portefeuille actif de tous les organismes, préparer une revue, exporter les informations externes | Portefeuille, synthèse, échéancier, revue imprimable et fiche externe ; [filtres de revue](FRONT_FILTRES.md#revue-super-client) | Lecture seule ; études non terminées des organismes actifs, champs externes uniquement |
| [ADMIN](../CDCF_PROFILS/05_ADMINISTRATEUR.md) | Administrer utilisateurs et référentiels, consulter l'audit et tester les rôles en développement | Espace administration ; réutilisation des vues métier pendant la simulation de rôle | ADMIN et pilote central sont deux profils distincts ; le mode test ne change pas le compte en base |
| [Opérateur atelier](../CDCF_PROFILS/06_OPERATEUR_ATELIER_CIBLE.md) | Exécuter les opérations et relever les contrôles selon un dossier publié | **Cible à instruire, non réalisée dans le POC** | Aucun wireframe ni droit d'atelier à déduire des écrans documentaires du RP |

## Motifs communs à poursuivre

- **Portefeuille** : statut, étude, parc, nature, priorité, échéance, puis
  charge/site/spécialités seulement si le profil y a droit. Un clic ouvre la
  fiche dans un panneau en conservant la liste et ses tris/filtres.
- **Création** : un formulaire partagé demande le besoin et la nature ; la
  référence est générée automatiquement. Le Client ne choisit pas le site.
  Le pilote central peut créer un besoin affecté seulement à un site. Le RP
  renseigne ensuite estimation et fin planifiée dans son propre circuit.
- **Filtres** : valeurs multiples d'un même critère en alternative, critères
  différents cumulés, plusieurs tris dans l'ordre choisi. Pour le plan,
  distinguer filtre d'études et mois affichés.
- **Fiche** : même hiérarchie d'informations et même retour au contexte pour
  une tâche identique ; contenu externe limité à la projection Client.
- **États** : chargement, absence de résultat, donnée manquante, erreur et
  confirmation d'écriture doivent être spécifiés dans chaque parcours.

## Parcours métier à décliner après le pilote central

Ces parcours reprennent les demandes d'interface qui ont construit le POC.
Ils forment une liste de travail pour les futurs dossiers par profil, et ne
constituent pas encore des wireframes validés.

| Parcours | Enchaînement à documenter dans l'atelier | Points d'interface issus du POC |
|---|---|---|
| Création et orientation d'une étude | Client ou pilote interne décrit le besoin → référence automatique → validation centrale avec site et nature → affectation locale de la section et du RP | Formulaire commun par rubriques ; statut Ouvert puis À planifier ; champs conditionnés au rôle, sans double saisie |
| Vie d'une étude | RP propose un plan ou une replanification commentée → chef de section puis pilote local valident → le RP peut signaler un blocage → clôture soumise au même circuit | Fiche latérale avec statut, calendrier, indice et historique, actions contextuelles ; demandes visibles sans les confondre avec des décisions déjà effectives |
| Consultation du portefeuille | Choisir plusieurs sites ou valeurs métier → cumuler tris et filtres → ouvrir la fiche → revenir à la sélection | En-têtes interactifs, neuf colonnes internes dans l'ordre métier, six colonnes externes principales, critères actifs supprimables |
| Pointage et contrôle | RP/chef de section pointe sur cinq jours de la semaine, par étude ou activité → total par jour → pilote local ou chef de section contrôle dans son périmètre | Tableau hebdomadaire, totaux en pied de colonnes, contrôle distinct de la saisie ; gestion d'une semaine vide et des erreurs |
| Capacité locale | Pilote local ouvre un profil d'équipe → règle plafond journalier et disponibilité de chaque mois, spécialités et parts → consulte le plan | Disponibilité mensuelle de 0 à 100 %, plafond par défaut 7,6 h/jour, deux spécialités maximum dont la somme ne dépasse pas 100 % |
| Documents | RP ou chef de section réserve/libère un numéro, enregistre un brouillon au même indice, soumet une version → section/local donnent leurs avis | Parcours de brouillon sans réindexation, historique des versions et des validations, lecture des réservations par pilote local |
| Suivi externe Client | Client dépose la demande avec parc, nature, priorité et budget → suit les études de son organisme → ouvre la fiche | Statut, date souhaitée, échéance communiquée et messages publiés ; aucune donnée interne de charge ou d'affectation |
| Revue Super Client | Choisir les études actives de tous les organismes → voir alertes et échéances → ouvrir fiche externe → imprimer la sélection ou exporter la vue | Tri des échéances et de leur écart, communications datées, impression sans navigation de l'application |

Le passage d'un rôle à l'autre doit faire apparaître **qui produit la donnée,
qui la valide et qui la voit**. Les cas hors droit se vérifient auprès des
[permissions](../PERMISSIONS.md) et des réponses API, jamais par la seule
présence d'un bouton dans la maquette.

## Suite de la documentation

Le [dossier pilote central](pilote-central/README.md) est la première
application détaillée de la [méthode](METHODE.md). Pour les autres profils,
les CDCF et les documents historiques ci-dessus servent de matière initiale :
leurs parcours, wireframes et maquettes **restent à instruire avec les
utilisateurs concernés**. La ligne Opérateur atelier est strictement une cible.
