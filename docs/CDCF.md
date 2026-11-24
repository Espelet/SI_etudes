# CAHIER DES CHARGES FONCTIONNEL

> Correction utilisateur : Chef de section est un profil combinant RP et pilotage de sa seule section. Chef de bureau d’études reste fusionné dans Pilote local.

## SI ÉTUDES – Fonctions par profil utilisateur

## 1. Principe général

Le SI Études a vocation à constituer l’outil unique de production, de suivi et de pilotage du processus études.

Sa construction repose sur une logique incrémentale par profil utilisateur. La donnée métier est produite et mise à jour au niveau du responsable de projet, au plus près de la réalisation de l’étude. Elle est ensuite consolidée automatiquement afin d’alimenter les fonctions de pilotage du chef de section, du chef de bureau d’études, du pilote local puis du pilote central.

Le SI doit ainsi permettre de passer d’une logique de remontée et de consolidation manuelle de l’information à une logique dans laquelle **une donnée saisie une fois alimente automatiquement l’ensemble des niveaux de pilotage**.

Le **parc de véhicules ou de matériels concerné par l’étude constitue une donnée dimensionnante du SI Études**. Il ne doit pas être considéré comme une simple information descriptive, mais comme un critère structurant permettant de suivre, filtrer, prioriser et piloter le portefeuille d’études.

Le parc concerné doit notamment être pris en compte dans :

* la création et la qualification d’une étude ;
* la priorisation des études ;
* l’affectation des études ;
* le plan de charges ;
* les tableaux de bord locaux et centraux ;
* la production des indicateurs ;
* les fonctions d’aide à la décision.

Le SI doit également garantir la **maîtrise et la réversibilité de la donnée** : les pilotes locaux doivent pouvoir exporter l’ensemble des données relevant de leur périmètre et le pilote central l’ensemble des données du SI, au format CSV.

Le dossier de réparation et de contrôle doit pouvoir être **exploité directement en atelier**. Les opérations définies dans la gamme opératoire et les contrôles associés doivent être accessibles à l’opérateur afin qu’il puisse renseigner les résultats de contrôle au fur et à mesure de l’exécution des opérations.

---

# 2. Profil « Responsable de projet »

Le responsable de projet constitue le premier niveau d’alimentation du SI. Il renseigne l’activité réellement réalisée, assure le suivi de ses études et produit les données techniques nécessaires à leur conduite.

## 2.1. Pointage de l’activité

### RP-01 – Pointage journalier

Le SI doit permettre à chaque responsable de projet de renseigner quotidiennement son activité.

Le pointage doit pouvoir être réalisé :

* sur une étude dont il a la charge ;
* sur une catégorie d’activité hors étude.

Les catégories hors étude doivent être administrables sans modification du code de l’application. Elles comprennent notamment :

* assistance technique ;
* gestion / management ;
* autre activité ;
* absence.

Le responsable de projet doit pouvoir :

* renseigner le nombre d’heures réalisées ;
* modifier un pointage antérieur dans la limite des droits qui lui sont accordés ;
* visualiser son historique de pointage ;
* visualiser la répartition de son activité entre études et activités hors études.

Les heures renseignées sur une étude alimentent automatiquement :

* le nombre d’heures consommées ;
* le reste à charge de l’étude ;
* le plan de charges ;
* les indicateurs produits aux différents niveaux de pilotage.

---

## 2.2. Tableau de bord individuel

### RP-02 – Tableau de bord du responsable de projet

Chaque responsable de projet dispose d’un tableau de bord regroupant l’ensemble de son portefeuille d’études.

Pour chaque étude doivent notamment apparaître :

* l’intitulé et l’identifiant de l’étude ;
* le parc concerné ;
* son niveau de priorité ;
* le nombre d’heures prévues ;
* le nombre d’heures réalisées ;
* le reste à charge ;
* la date de fin souhaitée ;
* la date de fin planifiée ;
* son niveau d’avancement ;
* son statut.

Le tableau de bord doit faire apparaître de manière distincte les **études nécessitant une replanification**, notamment lorsque :

* le nombre d’heures consommées dépasse le volume prévu ;
* le reste à charge conduit à dépasser la date de fin planifiée ;
* la date de fin planifiée est dépassée alors que l’étude n’est pas terminée.

Chaque étude doit être accessible depuis le tableau de bord afin d’ouvrir sa fiche détaillée.

---

## 2.3. Fiche étude

### RP-03 – Consultation et gestion d’une étude

Chaque étude dispose d’une fiche unique regroupant les informations nécessaires à sa réalisation et à son pilotage.

Cette fiche comprend notamment :

* description du besoin client ;
* parc ou matériel concerné ;
* client ;
* bénéficiaire ;
* correspondant technique ;
* prescripteur ;
* responsable de projet ;
* site / bureau d’études ;
* spécialité(s) requise(s) ;
* nature de l’étude (classement métier unique, obligatoire à la création) ;
* imputation budgétaire ;
* niveau de priorité ;
* charge initialement estimée ;
* heures consommées ;
* reste à charge ;
* date de début ;
* date de fin souhaitée ;
* date de fin planifiée ;
* statut de l’étude ;
* principaux jalons.

Chaque étude doit obligatoirement être rattachée à un **parc de véhicules ou de matériels de référence**.

Cette donnée doit permettre :

* d’identifier immédiatement le parc concerné par l’étude ;
* de filtrer et regrouper les études par parc ;
* de suivre la charge associée à chaque parc ;
* de mesurer l’avancement du portefeuille d’études par parc ;
* d’intégrer le niveau de priorité du parc dans la priorisation de l’étude.

Les listes et référentiels employés, notamment le référentiel des parcs, doivent autant que possible être administrables par les utilisateurs habilités.

---

## 2.4. Gestion documentaire

### RP-04 – Réservation des identifiants documentaires

Pendant la réalisation de l’étude, le responsable de projet doit pouvoir réserver un numéro d’identification unique pour les documents produits.

Cette fonction doit notamment couvrir :

* les plans de définition ;
* les gammes opératoires ;
* les plans de contrôle ;
* les dossiers de réparation et de contrôle ;
* les documents RAC ;
* tout autre type documentaire paramétré dans le SI.

Le SI doit garantir :

* l’unicité de l’identifiant ;
* la traçabilité de son attribution ;
* son rattachement à une étude ;
* son rattachement à une version du document.

---

### RP-05 – Génération documentaire

Le SI doit permettre de générer automatiquement, à partir des données renseignées dans l’étude, les principaux documents nécessaires à la constitution d’un dossier de réparation et de contrôle.

Cette fonction doit notamment permettre la production de :

* gammes opératoires ;
* plans de contrôle associés ;
* listes d’outillages ;
* données et documents constitutifs du dossier de réparation ;
* documents nécessaires au processus RAC.

L’objectif est de garantir la standardisation de la documentation produite et de limiter les doubles saisies.

Le dossier de réparation et de contrôle généré doit être structuré de manière à permettre son exploitation numérique en atelier. La gamme opératoire doit notamment permettre d’associer à chaque opération :

* les instructions nécessaires à sa réalisation ;
* les outillages nécessaires ;
* les caractéristiques ou cotes à contrôler ;
* les valeurs attendues et tolérances associées ;
* les éléments de contrôle à renseigner par l’opérateur.

---

### RP-06 – Circuit de validation

Tout document nécessitant une qualification ou une validation doit être soumis à un circuit de validation interne.

Le SI doit permettre de gérer a minima les états :

**Brouillon → Soumis à validation → Validé / Refusé → Diffusé**

En fonction du type de document, le circuit pourra faire intervenir :

* le responsable de projet ;
* le chef de section ;
* le chef du bureau d’études ;
* tout autre valideur défini par le processus.

Le SI conserve l’identité du valideur, la date de validation et l’historique des différentes versions.

---

# 3. Profil « Opérateur atelier »

L’opérateur atelier exploite le dossier de réparation et de contrôle produit par le bureau d’études afin d’exécuter les opérations prévues et de renseigner les résultats de contrôle associés.

## 3.1. Accès aux opérations de la gamme

### OA-01 – Onglet atelier

Le SI doit mettre à disposition de l’opérateur un **onglet atelier** permettant d’accéder aux opérations de la gamme opératoire correspondant au dossier de réparation et de contrôle concerné.

L’opérateur doit pouvoir consulter, pour chaque opération :

* l’ordre des opérations ;
* la description de l’opération à réaliser ;
* les consignes techniques associées ;
* les outillages nécessaires ;
* les documents, plans ou références utiles ;
* les caractéristiques et points de contrôle associés.

L’interface doit permettre une utilisation simple au poste de travail et présenter prioritairement les informations nécessaires à l’exécution de l’opération en cours.

---

## 3.2. Saisie des contrôles en atelier

### OA-02 – Renseignement des résultats de contrôle

À chaque étape pour laquelle un contrôle est prévu, l’opérateur doit pouvoir renseigner directement dans le SI le résultat du contrôle réalisé.

Le SI doit notamment permettre de saisir :

* une cote ou une valeur mesurée après opération ;
* un résultat conforme / non conforme ;
* une observation ou un commentaire ;
* toute information de contrôle définie dans la gamme opératoire.

Lorsque des valeurs nominales et tolérances sont définies, le SI doit pouvoir comparer la valeur renseignée aux critères attendus et signaler les écarts.

Chaque résultat de contrôle doit être rattaché :

* à l’étude ;
* au dossier de réparation et de contrôle ;
* à l’opération concernée ;
* à l’opérateur ayant réalisé la saisie ;
* à la date et à l’heure de la saisie.

---

## 3.3. Traçabilité de l’exécution

### OA-03 – Suivi d’exécution du dossier

Le SI doit permettre de suivre l’état d’exécution des différentes opérations de la gamme.

Chaque opération doit pouvoir disposer a minima d’un état :

**À réaliser → En cours → Réalisée → Contrôlée**

Le SI doit conserver l’historique des saisies et modifications réalisées en atelier afin d’assurer la traçabilité du dossier de réparation et de contrôle.

---

# 4. Profil « Chef de section / Chef de BE / Pilote local »

Le niveau local doit disposer des fonctions nécessaires à l’ouverture des études, à l’affectation des ressources et au pilotage de la production.

## 4.1. Création et affectation des études

### PL-01 – Création d’une étude

Les utilisateurs habilités doivent pouvoir ouvrir une nouvelle étude et renseigner les informations nécessaires à sa prise en compte.

Ils doivent notamment pouvoir définir :

* le besoin ;
* le client et le bénéficiaire ;
* la priorité ;
* le parc concerné ;
* les délais demandés ;
* les spécialités nécessaires ;
* la charge prévisionnelle ;
* la nature de l’étude ;
* les données budgétaires associées.

---

### PL-02 – Affectation d’une étude

Le responsable local doit pouvoir affecter une étude :

* à un site ;
* à une section ;
* à un responsable de projet.

L’affectation doit prendre en compte :

* la charge disponible ;
* les compétences nécessaires à la réalisation de l’étude ;
* le parc concerné ;
* l’expérience ou la spécialisation des responsables de projet sur ce parc.

---

## 4.2. Plan de charges local

### PL-03 – Pilotage du plan de charges

Le SI doit fournir une vision consolidée de la charge de la section ou du bureau d’études.

Cette vision doit permettre de comparer :

* la capacité disponible ;
* la charge planifiée ;
* le reste à charge des études en cours ;
* les nouvelles études à intégrer.

Le plan de charges doit pouvoir être visualisé :

* par responsable de projet ;
* par spécialité ;
* par période ;
* par niveau de priorité ;
* par parc ;
* par type d’étude.

La visualisation par parc doit permettre au pilote local :

* d’identifier la charge portée par chaque parc ;
* de détecter les parcs concentrant le plus d’études ou de retards ;
* d’arbitrer les ressources en fonction des priorités associées aux différents parcs.

---

## 4.3. Aide à l’affectation des études

### PL-04 – Pré-attribution assistée

Le SI doit proposer une aide à la décision pour l’affectation d’une nouvelle étude.

À partir des données disponibles, l’outil propose le ou les responsables de projet les plus adaptés en prenant notamment en compte :

* leurs spécialités et compétences ;
* les spécialités nécessaires à l’étude ;
* leur charge actuelle ;
* leur charge prévisionnelle ;
* les dates de disponibilité ;
* le niveau de priorité de l’étude ;
* les délais à respecter ;
* le parc concerné par l’étude ;
* le niveau de priorité associé à ce parc ;
* les compétences ou spécialisations détenues sur ce parc ;
* les autres études du même parc déjà présentes dans le plan de charges.

La priorité d’une étude ne doit donc pas être appréciée uniquement à partir de son niveau de priorité propre, mais également au regard de la **priorité opérationnelle du parc auquel elle se rattache**.

La décision définitive d’affectation demeure de la responsabilité du chef de section ou du responsable habilité.

---

## 4.4. Indicateurs locaux

### PL-05 – Tableau de bord de pilotage local

Le responsable local doit disposer d’indicateurs lui permettant notamment de connaître :

* le nombre d’études en cours ;
* le nombre d’études terminées ;
* le niveau d’avancement du portefeuille ;
* les études en retard ;
* les études à replanifier ;
* les études bloquées ;
* les charges consommées et restantes ;
* le taux de charge des responsables de projet ;
* les échéances à venir ;
* la répartition du portefeuille par priorité, parc et spécialité ;
* la charge et l’avancement par parc.

---

## 4.5. Export des données locales

### PL-06 – Export CSV du périmètre local

Le pilote local doit pouvoir **extraire l’ensemble des données relevant de son périmètre de responsabilité au format CSV**.

L’export doit notamment pouvoir inclure :

* les données descriptives des études ;
* les données de planification ;
* les priorités ;
* les parcs concernés ;
* les affectations ;
* les charges prévues, consommées et restantes ;
* les pointages d’activité ;
* les statuts et niveaux d’avancement ;
* les données nécessaires à la production des indicateurs.

L’export ne doit pas être limité aux seules données visibles dans le tableau de bord. Il doit permettre l’extraction de l’ensemble des données auxquelles le pilote local est habilité à accéder.

Le SI doit permettre :

* un export complet du périmètre local ;
* un export correspondant aux filtres appliqués par l’utilisateur ;
* la génération d’un fichier CSV exploitable dans les outils bureautiques et de traitement de données autorisés.

---

# 5. Profil « Pilote central du processus Études »

Le pilote central doit disposer d’une vision consolidée de l’ensemble du processus études.

Il agit également en tant qu’**administrateur fonctionnel du SI Études**. À ce titre, il assure la gestion des utilisateurs, l’attribution des profils et le contrôle des droits fonctionnels associés à chaque profil.

## 5.1. Vision consolidée multi-sites

### PC-01 – Portefeuille central

Le SI doit permettre de visualiser en temps réel l’ensemble du portefeuille d’études des différents sites.

Le pilote central doit notamment pouvoir filtrer et analyser les études selon :

* le site ;
* le bureau d’études ;
* le responsable de projet ;
* le parc ;
* la spécialité ;
* le client ;
* le bénéficiaire ;
* le niveau de priorité ;
* le statut ;
* la nature de l’étude ;
* la période.

Le parc constitue un axe majeur du pilotage central.

Le pilote central doit pouvoir :

* visualiser le portefeuille d’études par parc ;
* mesurer la charge actuelle et prévisionnelle par parc ;
* comparer la capacité disponible aux besoins associés à chaque parc ;
* identifier les études en retard ou à replanifier par parc.

---

## 5.2. Plan de charges consolidé

### PC-02 – Planification capacitaire

Le SI doit permettre de construire un plan de charges consolidé à partir :

* des capacités disponibles ;
* de la MACAP ;
* du reste à charge des études en cours ;
* des nouvelles études à réaliser ;
* des spécialités disponibles ;
* des niveaux de priorité ;
* des priorités associées aux différents parcs.

Il doit permettre d’identifier :

* les capacités disponibles ;
* les périodes de surcharge ;
* les spécialités sous tension ;
* les possibilités de répartition de la charge entre sites ;
* l’impact de l’intégration d’une nouvelle étude sur le portefeuille existant ;
* les tensions ou priorités spécifiques à certains parcs.

---

## 5.3. Aide à la décision centrale

### PC-03 – Simulation consultative d’accueil par site

Correction utilisateur : le pilote central simule un besoin d’étude à partir de ses
paramètres (parc, priorités, charge, dates et ventilation par spécialité), sans étude
préalablement créée. L’outil compare l’impact sur les plans de charges des sites.
Les simulations ne sont ni enregistrées ni appliquées ; aucune action de transfert
n’est implémentée. Les dépassements par site/spécialité/mois du plan de charges servent
à préparer les discussions entre sites, avec les références des études contributrices.

---

## 5.4. Indicateurs du processus P1

### PC-04 – Pilotage de la performance

Le SI doit produire automatiquement les indicateurs nécessaires au pilotage du processus études, notamment :

* respect des délais ;
* évolution du portefeuille ;
* niveau d’avancement des études ;
* charge et capacité disponibles ;
* volume d’études réalisées ;
* volume d’études en retard ;
* gains économiques associés aux études ;
* répartition des études par parc, site et spécialité ;
* consommation des ressources ;
* indicateurs nécessaires au suivi ISO 9001.

Le SI doit également permettre de suivre, pour chaque parc :

* le nombre d’études en portefeuille ;
* le nombre d’études en cours, terminées et en retard ;
* le niveau d’avancement global ;
* les heures consommées ;
* le reste à charge ;
* les échéances prévisionnelles ;
* les gains économiques associés ;
* la capacité mobilisée ;
* la répartition des études entre sites.

Ces indicateurs doivent être produits à partir des données opérationnelles du SI, sans consolidation manuelle.

---

## 5.5. Dialogue avec la SIMMT

### PC-05 – Relation client-fournisseur

Le SI doit permettre d’objectiver et de tracer le dialogue entre les services chargés des études et la SIMMT.

Il doit notamment permettre de partager ou restituer :

* les expressions de besoin ;
* les priorités ;
* le parc concerné ;
* la capacité des services chargés des études à prendre en compte une étude ;
* le site susceptible de la réaliser ;
* la date prévisionnelle de réalisation ;
* son état d’avancement ;
* les éventuelles difficultés ou décisions nécessaires.

---

## 5.6. Export consolidé des données

### PC-06 – Export CSV de l’ensemble des données du SI Études

Le pilote central doit pouvoir **extraire l’ensemble des données du SI Études au format CSV**, sur l’ensemble des sites et du portefeuille d’études.

L’export doit notamment couvrir :

* les données descriptives des études ;
* les données relatives aux parcs ;
* les priorités ;
* les affectations et responsabilités ;
* les données de planification ;
* les charges prévues, consommées et restantes ;
* les pointages d’activité ;
* les statuts, jalons et niveaux d’avancement ;
* les données utilisées pour la production des indicateurs ;
* toute autre donnée métier exploitable par le pilote central dans le SI.

L’export ne doit pas être limité aux données affichées dans les tableaux de bord ou restitutions graphiques.

Le SI doit permettre :

* un export complet de la base fonctionnelle accessible au pilote central ;
* un export correspondant aux filtres appliqués ;
* la conservation des intitulés de champs permettant une exploitation autonome des données ;
* la production d’un fichier CSV exploitable dans les outils bureautiques, statistiques ou de restitution autorisés.

---

## 5.7. Administration fonctionnelle de l’outil

### PC-07 – Gestion des utilisateurs et attribution des profils

Le pilote central agit en tant qu’**administrateur fonctionnel du SI Études**.

À ce titre, il doit pouvoir :

* créer, activer, désactiver ou modifier un compte utilisateur ;
* attribuer à chaque utilisateur un profil fonctionnel ;
* modifier le profil attribué à un utilisateur ;
* rattacher un utilisateur à son site, bureau d’études, section ou périmètre de responsabilité ;
* consulter la liste des utilisateurs et leurs profils ;
* contrôler la cohérence entre le profil attribué et le périmètre d’accès associé ;
* administrer le référentiel des parcs de véhicules ou de matériels ;
* **définir et modifier le niveau de priorité associé à chaque parc**.

Les profils fonctionnels comprennent notamment :

* responsable de projet ;
* opérateur atelier ;
* chef de section ;
* chef de bureau d’études ;
* pilote local ;
* pilote central / administrateur fonctionnel.

L’attribution d’un profil détermine les fonctions accessibles ainsi que le périmètre de données consultable et modifiable par l’utilisateur.

Toute création, suppression ou modification d’un compte, d’un profil ou d’un rattachement doit être historisée.

---

# 6. Fonctions transverses

## FT-01 – Gestion des droits par profil

Les fonctions et données accessibles sont déterminées selon le profil de l’utilisateur et son périmètre de responsabilité.

L’attribution et la modification des profils utilisateurs relèvent du **pilote central, agissant en tant qu’administrateur fonctionnel du SI Études**.

Le SI doit permettre une gestion des droits fondée sur les profils et les périmètres de responsabilité, de manière à garantir qu’un utilisateur n’accède qu’aux fonctions et aux données pour lesquelles il est habilité.

## FT-02 – Traçabilité

Toute modification structurante d’une étude, d’un pointage, d’un document ou d’une planification doit être historisée.

## FT-03 – Référentiels administrables

Les listes telles que les catégories de pointage, spécialités, statuts, types documentaires, niveaux de priorité ou référentiels de parcs doivent pouvoir évoluer sans modification du code.

Le **niveau de priorité associé à chaque parc** doit être paramétrable par le pilote central agissant en tant qu’administrateur fonctionnel. Toute modification de cette priorité doit être historisée.

## FT-04 – Interopérabilité

Le SI doit être conçu pour permettre des échanges avec les SI existants, notamment PMI et les outils de restitution de données.

## FT-05 – Indépendance du poste utilisateur

L’accès au SI doit être réalisé par navigateur et ne doit pas dépendre du système d’exploitation du poste utilisateur, notamment Windows ou Linux.

## FT-06 – Unicité de la donnée

Une information existante ne doit pas faire l’objet d’une ressaisie à chaque niveau hiérarchique. Les tableaux de bord locaux et centraux sont produits à partir de la donnée renseignée au niveau opérationnel.

## FT-07 – Parc comme donnée structurante

Le parc de véhicules ou de matériels doit être exploitable comme dimension transverse dans l’ensemble du SI.

Il doit pouvoir être utilisé comme critère :

* de filtrage ;
* de regroupement ;
* de priorisation ;
* d’affectation ;
* de planification ;
* de production d’indicateurs ;
* de simulation.

## FT-08 – Exploitation du dossier en atelier

Le SI doit permettre l’exploitation numérique du dossier de réparation et de contrôle au niveau de l’atelier.

Les opérations de la gamme opératoire doivent être consultables par l’opérateur et les contrôles associés doivent pouvoir être renseignés directement dans le SI au fur et à mesure de l’exécution.

Les résultats saisis en atelier constituent une donnée du dossier de réparation et de contrôle et doivent être conservés, historisés et exploitables dans les fonctions de suivi et de traçabilité.

## FT-09 – Export et réversibilité des données

Le SI doit garantir la possibilité d’extraire les données métier au format CSV.

Les droits d’export sont définis selon le profil :

* le pilote local peut exporter l’ensemble des données de son périmètre ;
* le pilote central peut exporter l’ensemble des données du SI Études.

L’export doit porter sur les données sources et ne pas être limité aux seuls indicateurs, vues ou tableaux affichés à l’écran.

Cette fonction doit contribuer à garantir :

* la maîtrise de la donnée par les services chargés des études ;
* la possibilité de réaliser des analyses complémentaires hors du SI ;
* la réversibilité et la portabilité des données ;
* l’absence de dépendance à un outil propriétaire pour l’accès aux données métier.

---

# 7. Logique d’implémentation incrémentale

Afin de maîtriser le périmètre fonctionnel et de disposer rapidement d’un premier outil utilisable, le développement est réalisé par incréments.

| Incrément                             | Fonctionnalités principales                                                                                                                                                                                                                                             | Finalité                                                                                                                                             |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **V1 – Socle opérationnel**           | Gestion des utilisateurs et des profils, attribution des droits par le pilote central, administration des référentiels et priorités des parcs, gestion des études, pointage des heures, portefeuille individuel, parc concerné, suivi charge consommée / reste à charge | Mettre en place le socle d’administration et la donnée opérationnelle dans le SI                                                                     |
| **V2 – Production métier et atelier** | Fiche étude enrichie, numérotation documentaire, génération documentaire, circuits de validation, onglet atelier, consultation de la gamme opératoire et saisie des contrôles                                                                                           | Remplacer les fonctions métier actuellement assurées par Access et rendre le dossier de réparation et de contrôle directement exploitable en atelier |
| **V3 – Pilotage local**               | Plan de charges, indicateurs locaux, gestion capacitaire, aide à l’affectation, pilotage par parc, export CSV du périmètre local                                                                                                                                        | Donner aux chefs de section et BE les moyens de piloter leur production et d’exploiter librement leurs données                                       |
| **V4 – Pilotage central**             | Consolidation multi-sites, MACAP, simulations, priorisation par étude et par parc, indicateurs P1, export CSV de l’ensemble des données                                                                                                                                 | Donner au pilotage central une vision consolidée, une capacité d’aide à la décision et la maîtrise complète des données                                    |
| **V5 – Intégration SI**               | Interfaces PMI, échanges SIMMT, QlikSense et autres SI nécessaires                                                                                                                                                                                                      | Supprimer les doubles saisies et intégrer le SI Études dans l’écosystème MCO-T                                                                       |

---

# 8. Principe directeur

**Le responsable de projet produit la donnée ; le niveau local pilote la production ; le niveau central pilote le processus.**

Chaque incrément doit produire une donnée directement réutilisable par l’incrément suivant, sans ressaisie ni consolidation manuelle.

Le **parc concerné** constitue une dimension transverse du SI et participe directement à la priorisation et à l’allocation des ressources.

## Correction utilisateur — séparation administrative

ADMIN est distinct de PILOTE_CENTRAL. L’administration des comptes, référentiels,
audit et tests de profils appartient à ADMIN. PILOTE_CENTRAL conserve le pilotage
métier multisites. Cette correction remplace les mentions historiques fusionnant
les deux fonctions. Le batch 08 est sauté ; le batch 09 est engagé directement.

## Extension cible — profil Client (batch 12, non implémenté)

Décision de planification du 25 septembre 2026 : introduire le Client dans un batch
dédié, décrit dans [BATCH_12.md](BATCH_12.md), avant les intégrations externes.
Le [CDCF Client](CDCF_PROFILS/07_CLIENT_CIBLE.md) détaille exigences et arbitrages.

Le Client peut créer une étude et suivre **toutes les demandes de son organisme**.
Le dépôt crée une étude Ouvert, avec référence automatique ; le pilote central
conserve la validation d’entrée, puis le circuit interne de planification s’applique.
L’accès externe expose le besoin et son suivi : statut, échéance communiquée et
commentaires explicitement destinés au Client. Il exclut charges, pointages,
capacités, affectations détaillées, historiques internes et documents non publiés.

Le rôle ne confère aucun droit de pilote. L’appartenance à un organisme est
administrée ; le champ descriptif client ne constitue jamais une habilitation.
Le transfert de site ne change pas l’organisme propriétaire du portefeuille.
Routage, champs de dépôt, publication et cas d’instruction restent à arbitrer
avant les développements correspondants. Les options de la fiche Client ne sont
pas automatiquement incluses par cette inscription à la roadmap.

## Batch 12 — implémentation 0028

Le profil Client est implémenté. Les paragraphes de cible ci-dessus sont
précisés par l’[ADR 0008](adr/0008-client-portal.md) et la [fiche batch 12](BATCH_12.md).
Dépôt sans site avec parc ; orientation centrale ; échéance et commentaire externe
du RP publiés uniquement après validation finale locale. Organismes et rattachements
sont administrés par ADMIN. Le choix du site et de la nature est confirmé avec la validation centrale depuis la fiche du portefeuille.
Le [batch 13 Super Client](BATCH_13.md) ouvre le suivi externe transversal en lecture seule, sur les études non terminées des organismes actifs. Les huit fonctions ont été validées : portefeuille, synthèse, échéancier, alertes, fiche, filtres/tris, CSV externe et revue imprimable.
