# 2. Parcours utilisateurs

Chaque parcours part d'une décision métier. Les identifiants `PC-Fxx` renvoient
aux [besoins](01_BESOIN.md). Les écrans du POC sont nommés ; les étapes de
validation métier restent à conduire.

## P1 — Qualifier une demande et choisir son site (PC-F01, PC-F07)

1. Ouvrir **Pilotage → Portefeuilles d'études** et filtrer sur **Ouvert** ;
   retrouver une demande Client ou une étude créée localement.
2. Ouvrir la fiche sans quitter la liste. Lire besoin, parc/priorité, nature,
   souhait d'échéance et historique. Une demande Client ne fournit pas de
   site de réalisation imposé par le demandeur.
3. Utiliser **Validation de l'étude** ; après **Valider l'étude**, renseigner
   le site et confirmer la nature. Vérifier l'action et la transition vers
   **À planifier** avant de revenir au même portefeuille.
4. Si le site doit changer plus tard, utiliser **Changer de site** en bas de
   fiche. Afficher la conséquence : nouvelle planification requise. La trace
   indique explicitement site de départ et site d'arrivée.

États à montrer : manque d'option de site, demande incomplète, refus serveur,
chargement de la fiche, validation en attente, site déjà affecté et retour au
portefeuille avec filtres conservés.

## P2 — Diagnostiquer une surcharge (PC-F02, PC-F03, PC-F04)

1. Choisir la spécialité, un ou plusieurs sites, puis la fenêtre de mois. Les
   filtres **Études prises en compte** et **Mois affichés** restent distincts.
2. Dans **Plan de charges**, comparer les sites d'une spécialité ligne par
   ligne. La cellule donne un taux et son état ; cliquer sur le mois tendu.
3. Dans le détail, lire l'histogramme ; changer de mois depuis ses barres.
   Consulter d'abord les études contributrices, classées par priorité de parc,
   puis d'étude, puis le tableau exact charge/capacité.
4. Ouvrir une étude, examiner sa fiche et revenir au même mois et aux mêmes
   filtres. Consulter **Indicateur** pour relier la tension aux échéances et à
   la fiabilité des prévisions.

États à montrer : aucun mois pertinent, capacité nulle, donnée absente,
ventilation incomplète, charge supérieure à 100 %, détail sans étude visible
dans le périmètre. Le reste à charge global d'une étude ne vaut pas sa
contribution exacte au mois sélectionné.

## P3 — Comparer l'accueil d'un nouveau besoin (PC-F05, PC-F06)

1. Ouvrir **Simulation par site** ; saisir parc, priorité d'étude, nature,
   charge, début, fin souhaitée et une ou deux spécialités totalisant 100 %.
2. Lancer la simulation. Comparer les sites par marge, dépassement ajouté,
   déficit et incertitudes ; sélectionner deux ou trois sites.
3. Ouvrir **Trajectoires mensuelles** pour comparer la même spécialité et les
   mêmes mois sur une échelle commune. Choisir un mois pour consulter les
   études concurrentes, heures déplacées, nouvelles fins estimées et reliquats.
4. Changer un paramètre du besoin : les anciens résultats ne sont plus
   présentés comme correspondant à la nouvelle saisie ; relancer le calcul.

La simulation est une consultation. Une décision d'affectation ou de transfert
suit son action métier distincte.

## P4 — Exporter pour une revue (PC-F08)

Depuis **Exports**, choisir le périmètre autorisé et télécharger le CSV.
L'export ne reprend pas les 18 mois visibles comme limite implicite et
n'expose pas les réservations ni les décisions documentaires. Une erreur de
périmètre doit être expliquée sans proposer d'accès plus large.
