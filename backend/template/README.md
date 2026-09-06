# Modèles documentaires du batch 07

Chaque type livré dispose d’un modèle `.html` (PDF WeasyPrint) et `.docx`
(DocxTemplate). `GENERIC` couvre les types paramétrés sans modèle spécifique.
Les modèles initiaux partagent une présentation A4 ; ils sont personnalisables
par type. Ce sont des formats initiaux de l’application, pas des formulaires
institutionnels homologués fournis par le métier.

Le contexte `paragraphs` est construit dans `app/modules/documents/rendering.py`
à partir de la version PostgreSQL : contexte de l’étude, contenu technique,
numéro, auteur, état et décisions. Ne placer aucune donnée réelle dans les modèles.
Le PDF échappe le texte utilisateur et n’autorise aucun chargement de ressource
externe. Le DOCX utilise `autoescape=True`.

Dans Word, conserver les balises de boucle dans des paragraphes séparés :
`{%p for paragraph in paragraphs %}`, `{{ paragraph }}`, `{%p endfor %}`.
Le fichier `base.html` définit le format PDF commun, les polices et la pagination.
Compose Watch synchronise ce dossier dans le backend.
