# Inventaire exhaustif du frontend pour l’audit DSFR

État du 26 septembre 2026. À lire avec le [rapport, les règles et les sources DSFR](../AUDIT_DSFR.md).

## 1. Traçabilité depuis le début du dépôt

Les sept commits disponibles sont listés ci-dessous. Le libellé historique d’un commit n’est pas une preuve du périmètre fonctionnel livré : se référer à la roadmap et au code actuel. Les fichiers non commités sont inclus dans le recensement.

| Commit | Date | Libellé historique |
|---|---|---|
| 01db22f | 2026-09-05 | :alien: Nouveau projet |
| 9ee0665 | 2026-09-05 | :alien: Premier batch |
| 8d45cbb | 2026-09-05 | :alien: batch 3 |
| 86ae391 | 2026-09-06 | :alien: batch 4 & 5 :alien: |
| c831700 | 2026-09-06 | :alien: batch 6, 7, 8, 10 |
| 1c70c95 | 2026-09-07 | :alien: début du front end ; pilotage central |
| d21d300 | 2026-09-11 | POC fonctionnel :alien: |

## 2. Tous les fichiers TSX hors tests

« Introduction » désigne le premier ajout du fichier repéré dans Git, pas la date de chaque contrôle. « Non commité » signifie que ce chemin n’a pas d’introduction trouvée dans l’historique. Les nombres comptent les déclarations JSX, sans développer les boucles ni les composants appelés.

| Fichier | Fonction / éléments intégrés | JSX | Introduction | Règles applicables |
|---|---|---:|---|---|
| [admin/ActiveFilters.tsx](../../../frontend/src/admin/ActiveFilters.tsx) | Anciens tags de filtres actifs ; aucun consommateur trouvé | 3 | 1c70c95 (2026-09-07) | [R19](../AUDIT_DSFR.md#r19) |
| [admin/AdminLayout.tsx](../../../frontend/src/admin/AdminLayout.tsx) | Authentification, identité, test de rôles et navigation ADMIN / aiguillage métier | 35 | 9ee0665 (2026-09-05) | [R01](../AUDIT_DSFR.md#r01), [R05](../AUDIT_DSFR.md#r05), [R06](../AUDIT_DSFR.md#r06), [R09](../AUDIT_DSFR.md#r09), [R20](../AUDIT_DSFR.md#r20), [R30](../AUDIT_DSFR.md#r30) |
| [admin/AssignmentWorkspace.tsx](../../../frontend/src/admin/AssignmentWorkspace.tsx) | Aide à l’affectation locale, saisie du besoin et propositions | 22 | 86ae391 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R13](../AUDIT_DSFR.md#r13), [R20](../AUDIT_DSFR.md#r20), [R22](../AUDIT_DSFR.md#r22) |
| [admin/AuditPage.tsx](../../../frontend/src/admin/AuditPage.tsx) | Journal d’audit, filtres, tableau et détail d’événement | 20 | 9ee0665 (2026-09-05) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R13](../AUDIT_DSFR.md#r13), [R15](../AUDIT_DSFR.md#r15), [R18](../AUDIT_DSFR.md#r18) |
| [admin/CapacityMonths.tsx](../../../frontend/src/admin/CapacityMonths.tsx) | Tableau site/spécialité/mois, charge, capacité et dépassement | 23 | c831700 (2026-09-06) | [R01](../AUDIT_DSFR.md#r01), [R13](../AUDIT_DSFR.md#r13), [R23](../AUDIT_DSFR.md#r23), [R25](../AUDIT_DSFR.md#r25) |
| [admin/CentralStudyValidation.tsx](../../../frontend/src/admin/CentralStudyValidation.tsx) | Validation centrale : onglet de qualification, site et nature | 17 | Non commité | [R07](../AUDIT_DSFR.md#r07), [R09](../AUDIT_DSFR.md#r09), [R16](../AUDIT_DSFR.md#r16), [R20](../AUDIT_DSFR.md#r20) |
| [admin/CentralSummary.tsx](../../../frontend/src/admin/CentralSummary.tsx) | Synthèses et tableaux site/spécialité, diagnostic capacitaire, heatmap | 44 | 1c70c95 (2026-09-07) | [R13](../AUDIT_DSFR.md#r13), [R17](../AUDIT_DSFR.md#r17), [R22](../AUDIT_DSFR.md#r22), [R23](../AUDIT_DSFR.md#r23), [R24](../AUDIT_DSFR.md#r24) |
| [admin/ClientOrganizationLink.tsx](../../../frontend/src/admin/ClientOrganizationLink.tsx) | Rattachement d’une étude à un organisme Client | 17 | Non commité | [R07](../AUDIT_DSFR.md#r07), [R09](../AUDIT_DSFR.md#r09), [R20](../AUDIT_DSFR.md#r20) |
| [admin/ClientWorkspace.tsx](../../../frontend/src/admin/ClientWorkspace.tsx) | Navigation Client, création, portefeuille et fiche externe | 14 | Non commité | [R05](../AUDIT_DSFR.md#r05), [R07](../AUDIT_DSFR.md#r07), [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R18](../AUDIT_DSFR.md#r18), [R19](../AUDIT_DSFR.md#r19) |
| [admin/DataTable.tsx](../../../frontend/src/admin/DataTable.tsx) | Tableau générique d’administration, états vides et pagination | 11 | 9ee0665 (2026-09-05) | [R13](../AUDIT_DSFR.md#r13), [R15](../AUDIT_DSFR.md#r15), [R20](../AUDIT_DSFR.md#r20) |
| [admin/DocumentContentEditor.tsx](../../../frontend/src/admin/DocumentContentEditor.tsx) | Saisie structurée du contenu documentaire | 15 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R27](../AUDIT_DSFR.md#r27) |
| [admin/DocumentWorkspace.tsx](../../../frontend/src/admin/DocumentWorkspace.tsx) | Documents, réservations, versions, brouillons, validations et fenêtres | 68 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R17](../AUDIT_DSFR.md#r17), [R18](../AUDIT_DSFR.md#r18), [R19](../AUDIT_DSFR.md#r19), [R20](../AUDIT_DSFR.md#r20), [R27](../AUDIT_DSFR.md#r27), [R28](../AUDIT_DSFR.md#r28) |
| [admin/ExportActions.tsx](../../../frontend/src/admin/ExportActions.tsx) | Actions de génération et téléchargement des exports | 12 | 1c70c95 (2026-09-07) | [R06](../AUDIT_DSFR.md#r06), [R20](../AUDIT_DSFR.md#r20), [R28](../AUDIT_DSFR.md#r28) |
| [admin/ExportWorkspace.tsx](../../../frontend/src/admin/ExportWorkspace.tsx) | Écran exports et paramètres de périmètre | 13 | d21d300 (2026-09-11) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R28](../AUDIT_DSFR.md#r28) |
| [admin/LoadHeatmap.tsx](../../../frontend/src/admin/LoadHeatmap.tsx) | Matrice mensuelle, légende, histogramme, valeurs et études au clic | 79 | 1c70c95 (2026-09-07) | [R06](../AUDIT_DSFR.md#r06), [R13](../AUDIT_DSFR.md#r13), [R18](../AUDIT_DSFR.md#r18), [R23](../AUDIT_DSFR.md#r23), [R24](../AUDIT_DSFR.md#r24) |
| [admin/LocalWorkspace.tsx](../../../frontend/src/admin/LocalWorkspace.tsx) | Navigation des pilotes et du chef de section selon leurs permissions | 16 | 86ae391 (2026-09-06) | [R05](../AUDIT_DSFR.md#r05), [R20](../AUDIT_DSFR.md#r20), [R30](../AUDIT_DSFR.md#r30) |
| [admin/ProjectWorkspace.tsx](../../../frontend/src/admin/ProjectWorkspace.tsx) | Espace RP, onglets, semaine, portefeuille, historique et confirmation | 27 | 8d45cbb (2026-09-05) | [R08](../AUDIT_DSFR.md#r08), [R14](../AUDIT_DSFR.md#r14), [R16](../AUDIT_DSFR.md#r16), [R18](../AUDIT_DSFR.md#r18), [R20](../AUDIT_DSFR.md#r20) |
| [admin/ReferencePage.tsx](../../../frontend/src/admin/ReferencePage.tsx) | Référentiels : liste, création/édition, activation | 34 | 9ee0665 (2026-09-05) | [R07](../AUDIT_DSFR.md#r07), [R09](../AUDIT_DSFR.md#r09), [R11](../AUDIT_DSFR.md#r11), [R13](../AUDIT_DSFR.md#r13), [R15](../AUDIT_DSFR.md#r15), [R18](../AUDIT_DSFR.md#r18) |
| [admin/ReportWorkspace.tsx](../../../frontend/src/admin/ReportWorkspace.tsx) | Portefeuille, plan de charges, filtres, fiche et onglets centraux | 65 | 86ae391 (2026-09-06) | [R08](../AUDIT_DSFR.md#r08), [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R16](../AUDIT_DSFR.md#r16), [R17](../AUDIT_DSFR.md#r17), [R18](../AUDIT_DSFR.md#r18), [R23](../AUDIT_DSFR.md#r23) |
| [admin/SimulationComparison.tsx](../../../frontend/src/admin/SimulationComparison.tsx) | Comparaison graphique mensuelle avant/après simulation | 20 | 1c70c95 (2026-09-07) | [R01](../AUDIT_DSFR.md#r01), [R24](../AUDIT_DSFR.md#r24), [R25](../AUDIT_DSFR.md#r25) |
| [admin/SimulationDisplacements.tsx](../../../frontend/src/admin/SimulationDisplacements.tsx) | Tableau des reports de charge et des nouvelles échéances | 23 | d21d300 (2026-09-11) | [R13](../AUDIT_DSFR.md#r13), [R19](../AUDIT_DSFR.md#r19), [R25](../AUDIT_DSFR.md#r25) |
| [admin/SimulationResults.tsx](../../../frontend/src/admin/SimulationResults.tsx) | Sites proposés, trajectoires, alertes, études concurrentes et conséquences | 117 | 1c70c95 (2026-09-07) | [R11](../AUDIT_DSFR.md#r11), [R13](../AUDIT_DSFR.md#r13), [R16](../AUDIT_DSFR.md#r16), [R17](../AUDIT_DSFR.md#r17), [R18](../AUDIT_DSFR.md#r18), [R19](../AUDIT_DSFR.md#r19), [R22](../AUDIT_DSFR.md#r22), [R25](../AUDIT_DSFR.md#r25) |
| [admin/SiteAssignmentWorkspace.tsx](../../../frontend/src/admin/SiteAssignmentWorkspace.tsx) | Formulaire du besoin central, calcul et affichage des simulations | 35 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R17](../AUDIT_DSFR.md#r17), [R20](../AUDIT_DSFR.md#r20), [R25](../AUDIT_DSFR.md#r25) |
| [admin/StudyDistribution.tsx](../../../frontend/src/admin/StudyDistribution.tsx) | Ventilation des heures entre spécialités et pourcentages | 14 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R20](../AUDIT_DSFR.md#r20) |
| [admin/StudyForm.tsx](../../../frontend/src/admin/StudyForm.tsx) | Création partagée des études et champs du besoin | 36 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10), [R21](../AUDIT_DSFR.md#r21) |
| [admin/StudyList.tsx](../../../frontend/src/admin/StudyList.tsx) | Portefeuille partagé : colonnes, filtres, tris, sélection et pagination | 57 | 1c70c95 (2026-09-07) | [R10](../AUDIT_DSFR.md#r10), [R11](../AUDIT_DSFR.md#r11), [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R15](../AUDIT_DSFR.md#r15), [R19](../AUDIT_DSFR.md#r19) |
| [admin/StudyOverview.tsx](../../../frontend/src/admin/StudyOverview.tsx) | Fiche complète : identité, mesures, jauges, caractéristiques et historique | 51 | 1c70c95 (2026-09-07) | [R01](../AUDIT_DSFR.md#r01), [R19](../AUDIT_DSFR.md#r19), [R21](../AUDIT_DSFR.md#r21), [R22](../AUDIT_DSFR.md#r22) |
| [admin/StudyPlanningHistory.tsx](../../../frontend/src/admin/StudyPlanningHistory.tsx) | Historique des indices, commentaires de replanification et changements de site | 13 | d21d300 (2026-09-11) | [R17](../AUDIT_DSFR.md#r17), [R19](../AUDIT_DSFR.md#r19), [R21](../AUDIT_DSFR.md#r21) |
| [admin/StudyReviewWorkflow.tsx](../../../frontend/src/admin/StudyReviewWorkflow.tsx) | Propositions, validations, blocage, clôture et historique des décisions | 49 | d21d300 (2026-09-11) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R17](../AUDIT_DSFR.md#r17), [R20](../AUDIT_DSFR.md#r20), [R21](../AUDIT_DSFR.md#r21) |
| [admin/StudyWorkflow.tsx](../../../frontend/src/admin/StudyWorkflow.tsx) | Cycle de vie, affectation, planification et transfert de site | 38 | 1c70c95 (2026-09-07) | [R06](../AUDIT_DSFR.md#r06), [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R20](../AUDIT_DSFR.md#r20), [R21](../AUDIT_DSFR.md#r21) |
| [admin/SuperClientWorkspace.tsx](../../../frontend/src/admin/SuperClientWorkspace.tsx) | Portefeuille transversal externe, compteurs, échéancier, alertes et fiche | 64 | Non commité | [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R16](../AUDIT_DSFR.md#r16), [R18](../AUDIT_DSFR.md#r18), [R19](../AUDIT_DSFR.md#r19), [R22](../AUDIT_DSFR.md#r22), [R26](../AUDIT_DSFR.md#r26), [R28](../AUDIT_DSFR.md#r28) |
| [admin/UserPage.tsx](../../../frontend/src/admin/UserPage.tsx) | Utilisateurs : rôles, périmètres, organisme et activation | 49 | 9ee0665 (2026-09-05) | [R07](../AUDIT_DSFR.md#r07), [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10), [R11](../AUDIT_DSFR.md#r11), [R13](../AUDIT_DSFR.md#r13), [R15](../AUDIT_DSFR.md#r15), [R18](../AUDIT_DSFR.md#r18), [R30](../AUDIT_DSFR.md#r30) |
| [admin/WeeklyReviewWorkspace.tsx](../../../frontend/src/admin/WeeklyReviewWorkspace.tsx) | Contrôle hebdomadaire des pointages et détails des contrôles | 23 | c831700 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R17](../AUDIT_DSFR.md#r17), [R19](../AUDIT_DSFR.md#r19), [R20](../AUDIT_DSFR.md#r20) |
| [admin/WorkforceWorkspace.tsx](../../../frontend/src/admin/WorkforceWorkspace.tsx) | Équipe, recherche, disponibilités mensuelles et spécialités | 28 | 86ae391 (2026-09-06) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R20](../AUDIT_DSFR.md#r20), [R29](../AUDIT_DSFR.md#r29) |
| [admin/project/ActivityHistory.tsx](../../../frontend/src/admin/project/ActivityHistory.tsx) | Historique filtré des pointages, tableau et correction | 48 | 1c70c95 (2026-09-07) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R13](../AUDIT_DSFR.md#r13), [R18](../AUDIT_DSFR.md#r18) |
| [admin/project/StudyPortfolio.tsx](../../../frontend/src/admin/project/StudyPortfolio.tsx) | Portefeuille RP et fiche latérale avec commandes métier | 14 | 1c70c95 (2026-09-07) | [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R18](../AUDIT_DSFR.md#r18), [R21](../AUDIT_DSFR.md#r21) |
| [admin/project/WeeklyGrid.tsx](../../../frontend/src/admin/project/WeeklyGrid.tsx) | Grille lundi–vendredi, lignes étude/activité, saisie et totaux | 38 | 1c70c95 (2026-09-07) | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R13](../AUDIT_DSFR.md#r13), [R14](../AUDIT_DSFR.md#r14), [R18](../AUDIT_DSFR.md#r18) |
| [admin/review/ReviewPrint.tsx](../../../frontend/src/admin/review/ReviewPrint.tsx) | Version imprimable de revue : synthèse, tableau et annexes | 49 | Non commité | [R01](../AUDIT_DSFR.md#r01), [R13](../AUDIT_DSFR.md#r13), [R26](../AUDIT_DSFR.md#r26) |
| [admin/review/ReviewStudyPanel.tsx](../../../frontend/src/admin/review/ReviewStudyPanel.tsx) | Fiche externe de revue, historique et échéances | 39 | Non commité | [R18](../AUDIT_DSFR.md#r18), [R19](../AUDIT_DSFR.md#r19), [R21](../AUDIT_DSFR.md#r21), [R26](../AUDIT_DSFR.md#r26) |
| [admin/review/SuperClientReview.tsx](../../../frontend/src/admin/review/SuperClientReview.tsx) | Préparation de revue, compteurs, filtres, sélection et options d’impression | 42 | Non commité | [R11](../AUDIT_DSFR.md#r11), [R12](../AUDIT_DSFR.md#r12), [R13](../AUDIT_DSFR.md#r13), [R18](../AUDIT_DSFR.md#r18), [R22](../AUDIT_DSFR.md#r22), [R26](../AUDIT_DSFR.md#r26) |
| [admin/studyViews/DateFilterFields.tsx](../../../frontend/src/admin/studyViews/DateFilterFields.tsx) | Conditions temporelles sur les échéances des études | 14 | Non commité | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R12](../AUDIT_DSFR.md#r12) |
| [admin/studyViews/FilterMenu.tsx](../../../frontend/src/admin/studyViews/FilterMenu.tsx) | Déclencheur d’en-tête et panneau de filtre/tri partagé | 6 | Non commité | [R06](../AUDIT_DSFR.md#r06), [R12](../AUDIT_DSFR.md#r12), [R18](../AUDIT_DSFR.md#r18) |
| [admin/studyViews/MonthWindow.tsx](../../../frontend/src/admin/studyViews/MonthWindow.tsx) | Sélection des mois visibles dans le plan de charges | 10 | Non commité | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R20](../AUDIT_DSFR.md#r20), [R23](../AUDIT_DSFR.md#r23) |
| [admin/studyViews/PlanFilters.tsx](../../../frontend/src/admin/studyViews/PlanFilters.tsx) | Composition des filtres du plan selon le profil | 18 | Non commité | [R07](../AUDIT_DSFR.md#r07), [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10), [R12](../AUDIT_DSFR.md#r12), [R19](../AUDIT_DSFR.md#r19) |
| [app/providers.tsx](../../../frontend/src/app/providers.tsx) | Fournisseurs de contexte : thème, authentification, données | 3 | 01db22f (2026-09-05) | [R01](../AUDIT_DSFR.md#r01), [R30](../AUDIT_DSFR.md#r30) |
| [app/router.tsx](../../../frontend/src/app/router.tsx) | Routes, enveloppe commune et points d’entrée des écrans | 21 | 01db22f (2026-09-05) | [R02](../AUDIT_DSFR.md#r02), [R03](../AUDIT_DSFR.md#r03), [R04](../AUDIT_DSFR.md#r04), [R05](../AUDIT_DSFR.md#r05), [R30](../AUDIT_DSFR.md#r30) |
| [auth/AuthProvider.tsx](../../../frontend/src/auth/AuthProvider.tsx) | Contexte d’authentification ; pas de widget métier propre | 1 | 9ee0665 (2026-09-05) | [R30](../AUDIT_DSFR.md#r30) |
| [auth/CallbackPage.tsx](../../../frontend/src/auth/CallbackPage.tsx) | Retour de connexion et erreur éventuelle | 4 | 9ee0665 (2026-09-05) | [R06](../AUDIT_DSFR.md#r06), [R20](../AUDIT_DSFR.md#r20), [R30](../AUDIT_DSFR.md#r30) |
| [design-system/SiteFrame.tsx](../../../frontend/src/design-system/SiteFrame.tsx) | En-tête, marque, accès direct au contenu, main et pied de page | 39 | Non commité | [R01](../AUDIT_DSFR.md#r01), [R02](../AUDIT_DSFR.md#r02), [R03](../AUDIT_DSFR.md#r03), [R04](../AUDIT_DSFR.md#r04) |
| [design-system/WorkspaceNavigation.tsx](../../../frontend/src/design-system/WorkspaceNavigation.tsx) | Menu partagé, destination active et ouverture mobile | 7 | Non commité | [R05](../AUDIT_DSFR.md#r05), [R06](../AUDIT_DSFR.md#r06) |
| [main.tsx](../../../frontend/src/main.tsx) | Montage de l’application et import des ressources DSFR locales | 3 | 01db22f (2026-09-05) | [R01](../AUDIT_DSFR.md#r01), [R02](../AUDIT_DSFR.md#r02) |
| [pages/HomePage.tsx](../../../frontend/src/pages/HomePage.tsx) | Accueil, état du service, connexion et mise en avant | 17 | 01db22f (2026-09-05) | [R01](../AUDIT_DSFR.md#r01), [R06](../AUDIT_DSFR.md#r06), [R20](../AUDIT_DSFR.md#r20), [R22](../AUDIT_DSFR.md#r22), [R30](../AUDIT_DSFR.md#r30) |
| [pages/NotFoundPage.tsx](../../../frontend/src/pages/NotFoundPage.tsx) | Page introuvable et accès de retour | 3 | 01db22f (2026-09-05) | [R01](../AUDIT_DSFR.md#r01), [R06](../AUDIT_DSFR.md#r06), [R20](../AUDIT_DSFR.md#r20) |

`ActiveFilters.tsx` est recensé comme code conservé sans usage trouvé ailleurs dans `frontend/src`. Son équivalent DSFR est décrit, mais ce fichier ne prouve pas l’existence d’un écran accessible. Les autres compositions sont suivies jusqu’aux routes et aux espaces qui les appellent.

## 3. Toutes les primitives MUI effectivement déclarées

Le thème contient aussi des réglages de composants qui ne sont pas instanciés directement, par exemple `MuiCard`, `MuiRadio` et `MuiIconButton`. Ils ne sont pas artificiellement comptés comme des widgets intégrés. Inversement, MUI génère des sous-éléments internes qui demandent une inspection du DOM rendu.

| Primitive importée de `@mui/material` | Occurrences | Équivalent et règles |
|---|---:|---|
| `Accordion` | 4 | [R17](../AUDIT_DSFR.md#r17) |
| `AccordionDetails` | 4 | [R17](../AUDIT_DSFR.md#r17) |
| `AccordionSummary` | 4 | [R17](../AUDIT_DSFR.md#r17) |
| `Alert` | 131 | [R20](../AUDIT_DSFR.md#r20) |
| `Autocomplete` | 2 | [R10](../AUDIT_DSFR.md#r10) |
| `Box` | 57 | [R01](../AUDIT_DSFR.md#r01) |
| `Button` | 116 | [R06](../AUDIT_DSFR.md#r06) |
| `ButtonBase` | 1 | [R06](../AUDIT_DSFR.md#r06), [R22](../AUDIT_DSFR.md#r22) |
| `Checkbox` | 4 | [R11](../AUDIT_DSFR.md#r11) |
| `Chip` | 36 | [R19](../AUDIT_DSFR.md#r19) |
| `CircularProgress` | 2 | [R20](../AUDIT_DSFR.md#r20) |
| `Container` | 4 | [R01](../AUDIT_DSFR.md#r01) |
| `CssBaseline` | 1 | [R01](../AUDIT_DSFR.md#r01) |
| `Dialog` | 12 | [R18](../AUDIT_DSFR.md#r18) |
| `DialogActions` | 7 | [R18](../AUDIT_DSFR.md#r18), [R06](../AUDIT_DSFR.md#r06) |
| `DialogContent` | 11 | [R18](../AUDIT_DSFR.md#r18) |
| `DialogTitle` | 12 | [R18](../AUDIT_DSFR.md#r18) |
| `Drawer` | 5 | [R18](../AUDIT_DSFR.md#r18) |
| `FormControlLabel` | 5 | [R07](../AUDIT_DSFR.md#r07), [R11](../AUDIT_DSFR.md#r11) |
| `LinearProgress` | 1 | [R20](../AUDIT_DSFR.md#r20) |
| `Link` | 1 | [R06](../AUDIT_DSFR.md#r06) |
| `MenuItem` | 77 | [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10) |
| `Paper` | 41 | [R01](../AUDIT_DSFR.md#r01), [R22](../AUDIT_DSFR.md#r22) |
| `Popover` | 1 | [R12](../AUDIT_DSFR.md#r12), [R18](../AUDIT_DSFR.md#r18) |
| `Stack` | 129 | [R01](../AUDIT_DSFR.md#r01) |
| `Step` | 1 | [R21](../AUDIT_DSFR.md#r21) |
| `StepLabel` | 1 | [R21](../AUDIT_DSFR.md#r21) |
| `Stepper` | 1 | [R21](../AUDIT_DSFR.md#r21) |
| `Switch` | 2 | [R11](../AUDIT_DSFR.md#r11) |
| `Tab` | 9 | [R16](../AUDIT_DSFR.md#r16) |
| `Table` | 12 | [R13](../AUDIT_DSFR.md#r13), [R14](../AUDIT_DSFR.md#r14) |
| `TableBody` | 12 | [R13](../AUDIT_DSFR.md#r13) |
| `TableCell` | 81 | [R13](../AUDIT_DSFR.md#r13) |
| `TableContainer` | 11 | [R13](../AUDIT_DSFR.md#r13) |
| `TableFooter` | 1 | [R13](../AUDIT_DSFR.md#r13), [R14](../AUDIT_DSFR.md#r14) |
| `TableHead` | 12 | [R13](../AUDIT_DSFR.md#r13) |
| `TablePagination` | 2 | [R15](../AUDIT_DSFR.md#r15) |
| `TableRow` | 31 | [R13](../AUDIT_DSFR.md#r13) |
| `Tabs` | 5 | [R16](../AUDIT_DSFR.md#r16) |
| `TextField` | 95 | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10), [R29](../AUDIT_DSFR.md#r29) |
| `ThemeProvider` | 1 | [R01](../AUDIT_DSFR.md#r01) |
| `Typography` | 291 | [R01](../AUDIT_DSFR.md#r01) |
| **Total : 42 primitives** | **1236** | |

## 4. Éléments natifs et compositions spécifiques

| Éléments recensés | Emplois | Équivalent / règles |
|---|---|---|
| `header`, `main`, `footer`, `nav`, listes de navigation, marque | Enveloppe et navigation | [R01](../AUDIT_DSFR.md#r01), [R02](../AUDIT_DSFR.md#r02), [R03](../AUDIT_DSFR.md#r03), [R04](../AUDIT_DSFR.md#r04), [R05](../AUDIT_DSFR.md#r05) |
| `a`, `button`, composants React Router `Link` | Navigation, accès rapides, actions | [R06](../AUDIT_DSFR.md#r06) |
| `form`, champs générés par MUI | Saisie et validation | [R07](../AUDIT_DSFR.md#r07), [R08](../AUDIT_DSFR.md#r08), [R09](../AUDIT_DSFR.md#r09), [R10](../AUDIT_DSFR.md#r10), [R11](../AUDIT_DSFR.md#r11) |
| `table`, `thead`, `tbody`, `tr`, `th`, `td` | Capacité, reporting et impression | [R13](../AUDIT_DSFR.md#r13), [R26](../AUDIT_DSFR.md#r26) |
| `details`, `summary`, `Box component="details"` | Historiques et diagnostics repliables | [R17](../AUDIT_DSFR.md#r17) |
| `svg`, `g`, `rect`, `line`, `circle`, `text`, `title` | Histogramme du plan de charges | [R24](../AUDIT_DSFR.md#r24) |
| `Box role="img"`, barres CSS, jauges décoratives | Comparaison simulée et fiche étude | [R22](../AUDIT_DSFR.md#r22), [R25](../AUDIT_DSFR.md#r25) |
| Boutons en cellules colorées | Carte de chaleur et accès au détail | [R13](../AUDIT_DSFR.md#r13), [R23](../AUDIT_DSFR.md#r23) |
| `h1`–`h3`, `p`, `strong`, `small`, `span`, listes, `section`, `article`, conteneurs | Structure textuelle, mise en page et impression | [R01](../AUDIT_DSFR.md#r01), [R22](../AUDIT_DSFR.md#r22), [R26](../AUDIT_DSFR.md#r26) |
| `window.confirm` et protection `beforeunload` | Abandon de modifications de pointage | [R14](../AUDIT_DSFR.md#r14), [R18](../AUDIT_DSFR.md#r18) |
| Création d’ancre et de Blob, impression navigateur | Exports, téléchargements et revue | [R26](../AUDIT_DSFR.md#r26), [R28](../AUDIT_DSFR.md#r28) |
| Providers React, routage, authentification et cache de données | Infrastructure ; aucun objet graphique DSFR unique | [R01](../AUDIT_DSFR.md#r01), [R30](../AUDIT_DSFR.md#r30) |

Les classes DSFR natives de l’enveloppe et de l’accueil sont présentes dans les attributs de l’export. Les composants métier importés (`StudyList`, `StudyOverview`, etc.) sont tous détaillés au §2 ; leurs occurrences d’appel figurent dans le CSV/JSON.

## 5. Fichiers transversaux sans JSX

| Fichier | Rôle dans la vérification |
|---|---|
| [theme.ts](../../../frontend/src/app/theme.ts) | Adaptation des couleurs, polices, champs, boutons, tableaux, onglets et fenêtres MUI |
| [dsfr.css](../../../frontend/src/design-system/dsfr.css) | Navigation, focus, disposition et responsive |
| [config.ts](../../../frontend/src/admin/studyViews/config.ts) | Colonnes, champs et filtres disponibles selon le profil |
| [temporal.ts](../../../frontend/src/admin/studyViews/temporal.ts) | Conditions temporelles ; contrat de comportement des champs |
| [monthRange.ts](../../../frontend/src/admin/studyViews/monthRange.ts) | Fenêtre mensuelle du plan de charges |
| [reviewPrint.css](../../../frontend/src/admin/review/reviewPrint.css) | Mise en page imprimée et visibilité des éléments |
| [frontend/package.json](../../../frontend/package.json), [package-lock.json](../../../package-lock.json) | Version du paquet DSFR et dépendances effectivement installées |
| [index.html](../../../frontend/index.html), [Dockerfile](../../../frontend/Dockerfile) | Langue du document, ressources et installation des dépendances locales |
| [dsfr.spec.ts](../../../e2e/dsfr.spec.ts) | Parcours existant de l’enveloppe DSFR, du clavier et du formulaire mobile |

## 6. Export reproductible par occurrence

Le [script d’inventaire](../../../scripts/inventory-frontend.cjs) utilise le parseur TypeScript déjà présent dans les dépendances. Il ne se connecte ni à la base ni aux services métier. Depuis la racine, avec les dépendances frontend disponibles :

```sh
node scripts/inventory-frontend.cjs
```

Alternative avec l’image frontend locale déjà construite :

```sh
docker run --rm --pull=never --user "$(id -u):$(id -g)" \
  -v "$PWD/frontend:/app/frontend" \
  -v "$PWD/scripts:/app/scripts" \
  -v "$PWD/docs:/app/docs" \
  -w /app si_etudes-frontend node scripts/inventory-frontend.cjs
```

Sorties : [inventaire-jsx.csv](inventaire-jsx.csv) et [inventaire-jsx.json](inventaire-jsx.json). Le script réécrit ces deux fichiers, sans changer le code applicatif. Les lignes correspondent à l’état actuel ; les régénérer après modification du frontend. Les descriptions et correspondances de ce document restent une analyse manuelle à mettre à jour si le périmètre change.

Le relevé AST exclut les tests `.test.tsx`. Il conserve les attributs JSX explicites ; les propriétés propagées, les valeurs calculées, le DOM généré par MUI et les différents états d’exécution ne sont pas évalués. Les branches conditionnelles sont toutes inventoriées, qu’elles soient affichées ou non pour un profil donné.
