"""Render structured document snapshots as PDF with external resource loading restricted."""

from typing import cast

from jinja2 import Environment, FileSystemLoader, select_autoescape
from weasyprint import HTML  # type: ignore[import-untyped]

from app.modules.documents.rendering import TEMPLATES, paragraphs, template_name
from app.modules.documents.schemas import DocumentRead, VersionRead


def deny_external_resource(url: str) -> None:
    raise ValueError("External resources are not allowed in document rendering")


def generate_pdf(document: DocumentRead, version: VersionRead) -> bytes:
    environment = Environment(
        loader=FileSystemLoader(TEMPLATES), autoescape=select_autoescape(["html"])
    )
    template = environment.get_template(f"{template_name(document)}.html")
    html = template.render(paragraphs=paragraphs(document, version))
    return cast(bytes, HTML(string=html, url_fetcher=deny_external_resource).write_pdf())
