# CDCF par profil — approfondissement métier après POC

**Version 0.1 — 11 septembre 2026 — document de travail, non validé.**

Ce dossier transforme les enseignements du POC en supports d’entretien et en
attendus fonctionnels vérifiables. Il ne s’agit ni d’un manuel des écrans, ni d’un
engagement de réalisation, ni d’une validation de production.

## Documents à utiliser

| Document | Usage |
|---|---|
| [Socle commun](00_SOCLE_COMMUN.md) | Définitions, cycle de vie, frontières des profils, exigences transverses et arbitrages |
| [Responsable de projet](01_RESPONSABLE_PROJET.md) | Études affectées, planification, pointage, blocage, clôture et rédaction |
| [Chef de section](02_CHEF_SECTION.md) | Pilotage de section, validations et double casquette RP |
| [Pilote local](03_PILOTE_LOCAL.md) | Affectation, capacité du site, contrôle hebdomadaire et engagements |
| [Pilote central](04_PILOTE_CENTRAL.md) | Portefeuille multisite, capacité, simulation, priorisation et transfert |
| [Administrateur](05_ADMINISTRATEUR.md) | Accès, référentiels, audit et recette ; distinct du pilote central |
| [Opérateur atelier — cible non réalisée](06_OPERATEUR_ATELIER_CIBLE.md) | Exécution de gamme et résultats de contrôle, à instruire avant développement |
| [Client — socle batch 12](07_CLIENT_CIBLE.md) | Dépôt d’études et suivi d’un portefeuille Client ; portefeuille organisme et suivi externe confirmés |

Chaque fiche comprend mission, périmètre, exigences identifiées, critères de recette,
données produites, échanges, questions et tableau de décisions. Les exigences sont
une **base POC à confirmer** ; les questions restent ouvertes. La fiche atelier est
explicitement distincte des fonctions expérimentées.

## Conduite proposée des ateliers

Prévoir un représentant de chaque profil et, si possible, des pratiques différentes
selon les sites. Les durées ci-dessous sont des propositions d’organisation.

1. **Préparation** : transmettre la fiche et demander deux cas anonymisés, un cas courant
   et un cas difficile. Relever volumes, fréquence, documents, outils et irritants actuels.
2. **Atelier par profil, 60–90 minutes** : décrire d’abord le travail réel sans imposer les
   écrans du POC ; démontrer ensuite les fonctions utiles ; classer chaque exigence.
3. **Atelier interprofils** : rejouer une étude de sa création à sa clôture, avec refus,
   replanification, blocage, absence d’un valideur et transfert de site.
4. **Arbitrage** : traiter les divergences, nommer le décideur et fixer les critères
   d’acceptation, notamment pour les droits, les capacités et les engagements client.
5. **Consolidation** : produire la version approuvée, puis seulement en déduire les lots
   de réalisation et la recette. Ne pas confondre priorité métier et ordre des batches du POC.

## Grille d’entretien commune

- Quelle décision ou tâche cherchez-vous à accomplir ? Qu’est-ce qui la déclenche ?
- Quelles informations vous manquent, lesquelles ressaisissez-vous et qui les produit ?
- Quel résultat marque la fin du travail et qui l’utilise ensuite ?
- Quelle exception vous met aujourd’hui en difficulté ?
- Que faut-il interdire, tracer ou faire approuver ?
- Avec quels volumes, quelle fréquence et quel délai acceptable ?
- Quel test concret vous permettrait de dire que le SI répond au besoin ?

## Registre de décisions à renseigner

| ID | Profil(s) | Exigence / question | Situation observée | Décision retenue | Priorité | Décideur | Date | Preuve de recette |
|---|---|---|---|---|---|---|---|---|
| D-001 | | | | | Indispensable / souhaitable / ultérieur | | | |

Pour chaque exigence, choisir : **confirmée**, **à modifier**, **à supprimer** ou
**à approfondir**. Garder la raison et la personne ayant décidé. Une décision
transverse doit être répercutée dans toutes les fiches touchées.

## Priorités d’approfondissement

1. Définitions de charge, reste à faire, capacité et engagement de délai.
2. Circuit de validation, suppléances, auto-validation et gestion des demandes simultanées.
3. Droits d’affectation, changement de site et accès aux historiques après transfert.
4. Obligations documentaires et preuves nécessaires à la clôture.
5. Valeur attendue des simulations et indicateurs pour les décisions centrales.
6. Unité d’exécution atelier et traitement des non-conformités.
7. Volumétrie, réseau, sécurité, exploitation et reprise des données existantes.

## Sources et précautions de lecture

La base provient du [CDCF historique](../CDCF.md), de la [roadmap](../ROADMAP.md),
des [permissions](../PERMISSIONS.md), des [ADR](../adr/), des [évolutions du
frontend](../front/FRONT_PILOTE_CENTRAL.md) et des décisions utilisateur pendant le POC.
Les corrections récentes priment sur les descriptions historiques devenues caduques.
Les écarts structurants sont listés dans le socle commun plutôt que tranchés implicitement.

Ce dossier ne remplace pas `docs/CDCF.md` avant validation des ateliers. Il ne modifie
ni le code, ni les droits, ni les données. L’introduction du Client est désormais
programmée au [batch 12](../BATCH_12.md), suivant la mise à jour de la
[roadmap](../ROADMAP.md) du 25 septembre 2026 ; les options restent à arbitrer.

Les exports Word du dossier et du profil Client sont des instantanés antérieurs
à cette programmation ; les fichiers Markdown portent les mises à jour courantes.

Le socle Client est désormais implémenté au batch 12 ; voir [ADR 0008](../adr/0008-client-portal.md). Le [batch 13 Super Client](../BATCH_13.md) implémente les huit fonctions de suivi externe transversal validées. Intégrations : batch 14 ; durcissement : batch 15.
