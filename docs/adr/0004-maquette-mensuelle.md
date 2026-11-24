# Pilotage libre et maquette mensuelle

Décision issue de la demande utilisateur du 6 septembre 2026.

Le pilotage consulte un intervalle libre sans période enregistrée. Le plan de
charges démarre aujourd'hui et couvre toutes les échéances du périmètre. Les deux
vues partagent leurs filtres et tris. Le bureau d'études correspond au site.

La capacité est calculée du lundi au vendredi, sans calendrier de jours fériés :
plafond journalier (7,6 h par défaut) × disponibilité du mois (0–100 %, 100 %
par défaut). Un filtre de spécialité multiplie la capacité par sa part, parmi
au plus deux spécialités dont le total est ≤ 100 %.

La disponibilité mensuelle réduit la prévision, pas le plafond de pointage :
un mois à 0 % peut toujours recevoir des pointages d'absence. Tous les pointages
d'une journée, études et hors études, sont cumulés pour appliquer le plafond.
Un changement de plafond ne réécrit pas les pointages historiques ; les saisies
et corrections ultérieures sont contrôlées avec le plafond courant.

Les anciennes capacités par période restent conservées, mais ne constituent
plus la source des nouveaux calculs. Les consultations sont des projections de
l'état actuel, pas des instantanés historiques du portefeuille.
