"""Assemble the profile workshop specifications into a formatted Word document."""
from pathlib import Path
import re

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/CDCF_PROFILS'
OUTPUT = SOURCE / 'CDCF_SI_Etudes_par_profil.docx'
NAVY = '17365D'


def plain(text):
    return re.sub(r'\[([^]]+)\]\([^)]+\)', r'\1', text).replace('`', '')


def rich(paragraph, text):
    for i, piece in enumerate(re.split(r'\*\*(.*?)\*\*', plain(text))):
        run = paragraph.add_run(piece)
        run.bold = bool(i % 2)


def shade(cell, color):
    node = OxmlElement('w:shd')
    node.set(qn('w:fill'), color)
    cell._tc.get_or_add_tcPr().append(node)


def table(doc, lines):
    rows = [[v.strip() for v in line.strip().strip('|').split('|')] for line in lines]
    rows = [r for r in rows if not all(re.fullmatch(r':?-+:?', v.replace(' ', '')) for v in r)]
    t = doc.add_table(rows=0, cols=len(rows[0]))
    t.style = 'Table Grid'
    for index, values in enumerate(rows):
        row = t.add_row()
        for cell, value in zip(row.cells, values):
            rich(cell.paragraphs[0], value)
            for p in cell.paragraphs:
                p.paragraph_format.space_after = Pt(4)
                for run in p.runs:
                    run.font.size = Pt(9)
                    if index == 0:
                        run.bold = True
                        run.font.color.rgb = RGBColor.from_string('FFFFFF')
            shade(cell, NAVY if index == 0 else ('F0F4F8' if index % 2 else 'FFFFFF'))
        if index == 0:
            repeat = OxmlElement('w:tblHeader')
            row._tr.get_or_add_trPr().append(repeat)
    doc.add_paragraph()


def append_markdown(doc, path):
    lines = path.read_text().splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line.startswith('|'):
            group = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                group.append(lines[i]); i += 1
            table(doc, group)
            continue
        heading = re.match(r'^(#{1,6})\s+(.*)', line)
        if heading:
            doc.add_heading(plain(heading[2]), min(len(heading[1]), 3))
            i += 1
            continue
        quote = line.startswith('>')
        bullet = line.startswith('- ')
        numbered = re.match(r'^\d+\.\s+', line)
        text = line.lstrip('> ').strip() if quote else line[2:] if bullet else line
        i += 1
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||>|- |\d+\.\s)', lines[i].strip()):
            text += ' ' + lines[i].strip(); i += 1
        p = doc.add_paragraph(style='List Bullet' if bullet else 'Normal')
        if quote:
            p.paragraph_format.left_indent = Cm(.4)
        rich(p, text)


def main():
    doc = Document()
    section = doc.sections[0]
    section.page_width, section.page_height = Cm(21), Cm(29.7)
    section.top_margin = section.bottom_margin = Cm(1.8)
    section.left_margin = section.right_margin = Cm(1.6)
    normal = doc.styles['Normal']
    normal.font.name, normal.font.size = 'Calibri', Pt(10)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.08
    for name, size in [('Title', 30), ('Heading 1', 20), ('Heading 2', 14), ('Heading 3', 11)]:
        style = doc.styles[name]
        style.font.name, style.font.size = 'Calibri', Pt(size)
        style.font.color.rgb = RGBColor.from_string(NAVY)
    header = section.header.paragraphs[0]
    header.text = 'SMITer • SI Études | Expression du besoin par profil'
    header.style = doc.styles['Caption']
    footer = section.footer.paragraphs[0]
    footer.text = 'Version de travail 0.1 — 11 septembre 2026                                      Page '
    field = OxmlElement('w:fldSimple'); field.set(qn('w:instr'), 'PAGE')
    footer._p.append(field)
    doc.core_properties.title = 'SI Études — CDCF par profil utilisateur'
    doc.core_properties.subject = 'Ateliers métier après preuve de concept'
    doc.add_paragraph('SMITer', style='Subtitle')
    doc.add_heading('SI Études', 0)
    doc.add_heading('Cahier des charges fonctionnel\npar profil utilisateur', 0)
    doc.add_paragraph('Dossier d’approfondissement métier après POC', style='Subtitle')
    doc.add_paragraph('Version 0.1 • 11 septembre 2026')
    doc.add_paragraph('DOCUMENT DE TRAVAIL — À VALIDER EN ATELIER', style='Heading 2')
    doc.add_paragraph('Ce document rassemble le socle commun et les six profils métier. Il distingue les enseignements du POC, les exigences à confirmer et la cible atelier non réalisée. Il ne constitue ni une recette de production ni un engagement de réalisation.')
    doc.add_paragraph('Validation métier : ____________________\nDate : ____________________\nVersion approuvée : ____________________')
    doc.add_page_break()
    doc.add_heading('Sommaire', 1)
    files = [SOURCE/'README.md', *sorted(SOURCE.glob('[0-9][0-9]_*.md'))]
    for index, path in enumerate(files, 1):
        title = path.read_text().splitlines()[0].lstrip('# ')
        p = doc.add_paragraph()
        link = OxmlElement('w:hyperlink'); link.set(qn('w:anchor'), f'chapter{index}')
        run = OxmlElement('w:r'); value = OxmlElement('w:t'); value.text = f'{index}. {title}'
        run.append(value); link.append(run); p._p.append(link)
    doc.add_paragraph('Les titres du sommaire sont cliquables. Le volet Navigation de Word permet également de parcourir les sous-sections.')
    for index, path in enumerate(files, 1):
        doc.add_page_break()
        start = len(doc.paragraphs)
        append_markdown(doc, path)
        heading = doc.paragraphs[start]
        mark = OxmlElement('w:bookmarkStart'); mark.set(qn('w:id'), str(index)); mark.set(qn('w:name'), f'chapter{index}')
        end = OxmlElement('w:bookmarkEnd'); end.set(qn('w:id'), str(index))
        heading._p.insert(0, mark); heading._p.append(end)
    doc.save(OUTPUT)
    check = Document(OUTPUT)
    assert len(check.tables) >= 15
    assert len(check.sections) == 1
    print(f'{OUTPUT}\n{len(check.paragraphs)} paragraphes ; {len(check.tables)} tableaux')


if __name__ == '__main__':
    main()
