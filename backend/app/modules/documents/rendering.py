"""Common structured presentation used by the PDF and DOCX templates."""

from pathlib import Path

from app.modules.documents.schemas import DocumentRead, VersionRead

TEMPLATES = Path(__file__).resolve().parents[3] / "template"
TYPES = {"GAMME", "PLAN_CONTROLE", "LISTE_OUTILLAGES", "DRC", "RAC", "PLAN_DEFINITION"}


def template_name(document: DocumentRead) -> str:
    return document.type_code if document.type_code in TYPES else "GENERIC"


def paragraphs(document: DocumentRead, version: VersionRead) -> list[str]:
    lines = [
        f"{document.type_label} — {version.title}",
        f"{document.number} — Version {version.version} — {version.status}",
    ]
    if document.released_at:
        lines.append(f"NUMÉRO LIBÉRÉ : {document.release_reason}")
    if version.status != "DIFFUSE":
        lines.append("DOCUMENT NON DIFFUSÉ")
    lines += [
        f"Auteur : {version.study_snapshot.get('author_name', str(version.created_by_id))}",
        f"Création : {version.created_at.isoformat()}",
        f"Motif : {version.change_reason}",
        "DONNÉES DE L’ÉTUDE",
    ]
    labels = {
        "reference": "Référence",
        "title": "Étude",
        "description": "Besoin",
        "client": "Client",
        "beneficiary": "Bénéficiaire",
        "technical_contact": "Contact technique",
        "prescriber": "Prescripteur",
        "budget_code": "Budget",
        "park": "Parc",
        "site": "Site",
        "section": "Section",
        "responsible": "Responsable",
        "start_date": "Début",
        "requested_end_date": "Fin souhaitée",
        "planned_end_date": "Fin planifiée",
        "is_rac": "RAC",
        "is_innovation": "Innovation",
    }
    for key, label in labels.items():
        value = version.study_snapshot.get(key)
        if value is not None:
            lines.append(f"{label} : {value}")
    if not version.study_snapshot:
        lines.append("Version historique : contexte de l’étude non archivé.")
    content = version.content
    lines += [
        version.description,
        "OBJET ET PÉRIMÈTRE",
        content.purpose,
        "CONSIGNES DE SÉCURITÉ",
        content.safety_instructions,
    ]
    for index, operation in enumerate(content.operations, 1):
        lines.append(f"Opération {index} — {operation.title}")
        if document.type_code != "LISTE_OUTILLAGES":
            lines.append(operation.instructions)
        lines.append("Outillages : " + "; ".join(operation.tools))
        if document.type_code != "LISTE_OUTILLAGES":
            for control_index, control in enumerate(operation.controls, 1):
                lines += [
                    f"Contrôle {index}.{control_index} — {control.characteristic}",
                    f"Valeur attendue : {control.expected_value} — Tolérance : {control.tolerance}",
                    f"Méthode : {control.method}",
                ]
    tools = list(dict.fromkeys(tool for op in content.operations for tool in op.tools))
    lines += [
        "LISTE DES OUTILLAGES",
        *tools,
        "CONCLUSION / DISPOSITIONS PARTICULIÈRES",
        content.conclusion,
        "HISTORIQUE DES DÉCISIONS",
    ]
    for decision in version.decisions:
        lines.append(
            f"{decision.created_at.isoformat()} — {decision.actor_name} — {decision.action} — "
            f"{decision.previous_status} → {decision.next_status} : {decision.comment}"
        )
    return lines
