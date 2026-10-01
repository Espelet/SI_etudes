"""Render a document snapshot as DOCX using the installed local document templates."""

from io import BytesIO

from docxtpl import DocxTemplate  # type: ignore[import-untyped]

from app.modules.documents.rendering import TEMPLATES, paragraphs, template_name
from app.modules.documents.schemas import DocumentRead, VersionRead


def generate_docx(document: DocumentRead, version: VersionRead) -> bytes:
    template = DocxTemplate(TEMPLATES / f"{template_name(document)}.docx")
    template.render({"paragraphs": paragraphs(document, version)}, autoescape=True)
    buffer = BytesIO()
    template.save(buffer)
    return buffer.getvalue()
