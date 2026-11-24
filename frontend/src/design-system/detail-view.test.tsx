import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { DetailView } from './components';

it('conserve les valeurs de la liste et restitue le focus après deux niveaux de consultation', () => {
  function Example() {
    const [open, setOpen] = useState(false);
    const [study, setStudy] = useState(false);
    return (
      <div>
        <input aria-label="Filtre de la liste" defaultValue="Site A" />
        <button onClick={() => setOpen(true)}>Consulter le mois</button>
        <DetailView
          open={open}
          title="Charge du mois"
          onClose={() => setOpen(false)}
        >
          <input aria-label="Mois" defaultValue="2026-10" />
          <button onClick={() => setStudy(true)}>Consulter une étude</button>
          <DetailView
            open={study}
            title="Fiche étude"
            backLabel="Revenir au mois"
            onClose={() => setStudy(false)}
          >
            <p>Informations essentielles</p>
          </DetailView>
        </DetailView>
      </div>
    );
  }
  render(<Example />);
  const opener = screen.getByRole('button', { name: 'Consulter le mois' });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole('dialog', { name: 'Charge du mois' })).toHaveFocus();
  expect(
    screen.queryByRole('textbox', { name: 'Filtre de la liste' }),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: 'Mois' }), {
    target: { value: '2026-11' },
  });
  const next = screen.getByRole('button', { name: 'Consulter une étude' });
  next.focus();
  fireEvent.click(next);
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Fiche étude');
  expect(screen.getByRole('dialog', { name: 'Fiche étude' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Revenir au mois' }));
  expect(next).toHaveFocus();
  expect(screen.getByRole('textbox', { name: 'Mois' })).toHaveValue('2026-11');
  fireEvent.click(screen.getByRole('button', { name: 'Revenir à la liste' }));
  expect(opener).toHaveFocus();
  expect(
    screen.getByRole('textbox', { name: 'Filtre de la liste' }),
  ).toHaveValue('Site A');
});

it('masque le titre générique sans perdre le nom accessible du panneau', () => {
  render(
    <DetailView title="Fiche étude" hideTitle onClose={() => {}}>
      <h2>Réparer le moteur</h2>
    </DetailView>,
  );
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Fiche étude');
  expect(screen.getByRole('heading', { name: 'Fiche étude' })).toHaveClass(
    'fr-sr-only',
  );
  expect(
    screen.getByRole('heading', { name: 'Réparer le moteur' }),
  ).toBeVisible();
});
