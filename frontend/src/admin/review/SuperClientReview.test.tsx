import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SuperClientReview } from './SuperClientReview';
import {
  deadlineGap,
  defaultReviewOrder,
  type ExternalStudy,
  type ClientReview,
} from '../superClientReviewData';

const base: ExternalStudy = {
  id: 'a',
  reference: 'A',
  title: 'Réparer moteur',
  description: 'Description détaillée moteur',
  vehicle_park_id: 'p',
  vehicle_park: 'Clio',
  priority_id: 'p1',
  priority: 'P1',
  budget_code: 'B',
  beneficiary: 'Atelier',
  technical_contact: 'Camille',
  requested_end_date: '2027-01-01',
  communicated_end_date: '2027-01-16',
  nature: 'ETO',
  status: 'Bloquée',
  status_code: 'BLOQUEE',
  created_at: '2026-09-01T10:00:00Z',
  organization_id: 'o-a',
  organization: 'Organisme A',
  alerts: ['Échéance au-delà du besoin', 'Étude bloquée'],
  messages: [
    { published_at: '2026-09-25T10:00:00Z', comment: 'Nouvelle communication' },
    { published_at: '2026-09-15T10:00:00Z', comment: 'Première communication' },
  ],
};
const items: ExternalStudy[] = [
  base,
  {
    ...base,
    id: 'b',
    reference: 'B',
    title: 'Réparer freinage',
    description: 'Besoin freinage',
    communicated_end_date: null,
    organization_id: 'o-b',
    organization: 'Organisme B',
    alerts: ['Échéance non communiquée'],
    messages: [],
    status: 'Ouvert',
    status_code: 'OUVERTE',
  },
  {
    ...base,
    id: 'c',
    reference: 'C',
    title: 'Étude conforme',
    communicated_end_date: '2026-12-10',
    alerts: [],
    status: 'En cours',
    status_code: 'EN_COURS',
    messages: [],
  },
];
const review: ClientReview = { generated_at: '2026-09-26T12:00:00Z', items };
function mount() {
  const edit = vi.fn();
  render(
    <SuperClientReview
      review={review}
      onClose={vi.fn()}
      onEditSelection={edit}
    />,
  );
  return edit;
}

it('classe les points à suivre avant les études conformes et cumule indicateur et filtre de colonne', async () => {
  mount();
  const table = screen.getByRole('table', { name: 'Études de la revue' });
  const rows = within(table).getAllByRole('row');
  expect(rows[1]).toHaveTextContent('B — Réparer freinage');
  expect(rows[3]).toHaveTextContent('C — Étude conforme');
  expect(within(table).getAllByRole('columnheader')).toHaveLength(10);
  expect(within(table).getByText('+15 jours')).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', { name: 'Sans échéance communiquée : 1' }),
  );
  expect(within(table).queryByRole('button', { name: /A —/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Filtrer Organisme' }));
  fireEvent.change(
    screen.getByRole('combobox', { name: 'Valeurs Organisme' }),
    { target: { value: 'Organisme A' } },
  );
  fireEvent.keyDown(
    screen.getByRole('combobox', { name: 'Valeurs Organisme' }),
    { key: 'Enter' },
  );
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(
    within(table).getByText('Aucune étude ne correspond aux filtres.'),
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', { name: 'Toutes les études de la sélection' }),
  );
  expect(within(table).getByRole('button', { name: /A —/ })).toBeVisible();
  expect(within(table).queryByRole('button', { name: /B —/ })).toBeNull();
});
it('ouvre la fiche datée avec comparaison des dates et communications chronologiques', async () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'A — Réparer moteur' }));
  const detail = await screen.findByRole('dialog', { name: 'Fiche de revue' });
  expect(
    within(detail).getByText('Description détaillée moteur'),
  ).toBeVisible();
  expect(within(detail).getByText('Contact client : Camille')).toBeVisible();
  const first = within(detail).getByText('Première communication');
  const last = within(detail).getByText('Nouvelle communication');
  expect(
    first.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(within(detail).queryByText('Charge de travail')).toBeNull();
  fireEvent.click(
    within(detail).getByRole('button', { name: 'Revenir à la revue' }),
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'B — Réparer freinage' }),
  );
  const next = await screen.findByRole('dialog', { name: 'Fiche de revue' });
  expect(within(next).getByText('Aucun commentaire communiqué.')).toBeVisible();
});
it('imprime toute la sélection ou la vue filtrée sans limiter la pagination et ajoute les annexes à la demande', async () => {
  const edit = mount();
  fireEvent.click(
    screen.getByRole('button', { name: 'Sans échéance communiquée : 1' }),
  );
  const printed = document.getElementById('super-client-review')!;
  expect(printed.querySelectorAll('tbody tr')).toHaveLength(3);
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: 'Périmètre imprimé' }),
  );
  fireEvent.click(
    await screen.findByRole('option', { name: 'Vue filtrée (1)' }),
  );
  await waitFor(() =>
    expect(printed.querySelectorAll('tbody tr')).toHaveLength(1),
  );
  expect(printed).toHaveTextContent('Réparer freinage');
  expect(printed).not.toHaveTextContent('Réparer moteur');
  expect(printed.querySelectorAll('.review-appendix')).toHaveLength(0);
  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Regrouper par organisme' }),
  );
  fireEvent.click(
    screen.getByRole('checkbox', {
      name: 'Joindre les fiches détaillées en annexe',
    }),
  );
  expect(printed.querySelectorAll('.review-appendix')).toHaveLength(1);
  expect(printed).toHaveTextContent('Besoin freinage');
  fireEvent.click(
    screen.getByRole('button', { name: 'Modifier la sélection' }),
  );
  expect(edit).toHaveBeenCalledOnce();
});
it('calcule les écarts en jours calendaires indépendamment des changements d’heure', () => {
  expect(
    deadlineGap({
      ...base,
      requested_end_date: '2026-03-28',
      communicated_end_date: '2026-03-30',
    }),
  ).toBe(2);
  expect(deadlineGap({ ...base, communicated_end_date: null })).toBeNull();
  expect(defaultReviewOrder(items).map((s) => s.id)).toEqual(['b', 'a', 'c']);
});

it('filtre les dates communiquées sans repli sur le besoin et trie les écarts numériquement', async () => {
  mount();
  const table = screen.getByRole('table', { name: 'Études de la revue' });
  fireEvent.click(
    screen.getByRole('button', { name: 'Filtrer Échéance communiquée' }),
  );
  expect(screen.queryByRole('combobox', { name: 'Date à filtrer' })).toBeNull();
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: 'Condition temporelle' }),
  );
  fireEvent.click(screen.getByRole('option', { name: 'Sans date renseignée' }));
  fireEvent.click(screen.getByRole('button', { name: 'Appliquer' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  expect(within(table).getAllByRole('row')).toHaveLength(2);
  expect(
    within(table).getByRole('button', { name: 'B — Réparer freinage' }),
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Réinitialiser les filtres et le tri du tableau',
    }),
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Filtrer Écart au besoin' }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Tri croissant' }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le filtre' }));
  const rows = within(table).getAllByRole('row');
  expect(rows[1]).toHaveTextContent('C — Étude conforme');
  expect(rows[2]).toHaveTextContent('A — Réparer moteur');
  expect(rows[3]).toHaveTextContent('B — Réparer freinage');
});
