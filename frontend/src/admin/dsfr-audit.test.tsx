import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { FilterMenu } from './studyViews/FilterMenu';
import { CapacityMonths } from './CapacityMonths';

it('toutes les déclarations de tableaux de données ont une légende non vide', () => {
  const failures: string[] = [];
  function scan(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        scan(path);
        continue;
      }
      if (!path.endsWith('.tsx') || path.includes('.test.')) continue;
      const source = ts.createSourceFile(
        path,
        readFileSync(path, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      function visit(node: ts.Node) {
        if (
          ts.isJsxElement(node) &&
          ['Table', 'table'].includes(
            node.openingElement.tagName.getText(source),
          )
        ) {
          const caption = node.children.find(
            (child) =>
              ts.isJsxElement(child) &&
              child.openingElement.tagName.getText(source) === 'caption',
          );
          if (
            !caption ||
            !ts.isJsxElement(caption) ||
            !caption.children.some((child) => child.getText(source).trim())
          )
            failures.push(path);
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  scan(join(process.cwd(), 'src'));
  expect(failures).toEqual([]);
});

it('les filtres annoncent le sens et le rang du tri et relient leur panneau', () => {
  render(
    <FilterMenu label="Parc" active indicator="↓ 2">
      <button>Option</button>
    </FilterMenu>,
  );
  const trigger = screen.getByRole('button', { name: 'Filtrer Parc' });
  expect(trigger).toHaveAccessibleDescription(
    'Filtre actif. Tri décroissant, priorité 2',
  );
  fireEvent.click(trigger);
  const dialog = screen.getByRole('dialog', { name: 'Filtre Parc' });
  expect(trigger).toHaveAttribute('aria-controls', dialog.id);
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('le dépassement capacitaire conserve une explication textuelle et une couleur CSS valide', () => {
  render(
    <CapacityMonths
      rows={[
        {
          site_id: 's',
          site: 'Site',
          skill_id: 'm',
          speciality: 'Mécanique',
          month: '2026-10',
          load: '110',
          capacity: '100',
          excess_hours: '10',
          uncertain_studies: 0,
          study_references: [],
        },
      ]}
    />,
  );
  expect(screen.getByRole('table')).toHaveAccessibleName(
    'Charge et capacité mensuelles par site et spécialité',
  );
  expect(screen.getByRole('cell', { name: '10' }).style.color).toBe(
    'var(--text-default-error)',
  );
  expect(screen.getByText('Dépassement capacitaire')).toBeVisible();
});
