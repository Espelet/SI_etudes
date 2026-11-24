import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { WorkspaceNavigation } from './WorkspaceNavigation';
import { Pagination } from './components';

it('regroupe les destinations, indique le groupe actif et restitue le focus sur Échap', () => {
  render(
    <MemoryRouter initialEntries={['/capacity']}>
      <WorkspaceNavigation
        label="Test"
        items={[
          { label: 'Accueil', to: '/' },
          { label: 'Capacités', to: '/capacity', group: 'Organisation' },
          { label: 'Contrôle', to: '/control', group: 'Organisation' },
        ]}
      />
    </MemoryRouter>,
  );
  const group = screen.getByRole('button', { name: 'Organisation' });
  expect(group).toHaveAttribute('aria-current', 'true');
  expect(
    screen.queryByRole('link', { name: 'Capacités' }),
  ).not.toBeInTheDocument();
  fireEvent.click(group);
  const destination = screen.getByRole('link', { name: 'Capacités' });
  expect(destination).toHaveAttribute('aria-current', 'page');
  destination.focus();
  fireEvent.keyDown(destination, { key: 'Escape' });
  expect(group).toHaveFocus();
  expect(group).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(group);
  fireEvent.click(screen.getByRole('link', { name: 'Contrôle' }));
  expect(group).toHaveAttribute('aria-expanded', 'false');
});

it('pagine avec extrémités, troncature, état courant et retour aux résultats', () => {
  function List() {
    const [page, setPage] = useState(0);
    return (
      <>
        <div id="results" tabIndex={0}>
          Résultats
        </div>
        <Pagination
          label="Pagination test"
          count={1000}
          page={page}
          pageSize={25}
          onPage={setPage}
          resultsId="results"
        />
      </>
    );
  }
  render(<List />);
  expect(
    screen.getByRole('button', { name: 'Page précédente' }),
  ).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Page 40' }));
  expect(screen.getByRole('button', { name: 'Page 40' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(screen.getByRole('button', { name: 'Page suivante' })).toBeDisabled();
  expect(screen.getByText('Résultats')).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('976–1000 sur 1000');
  fireEvent.click(screen.getByRole('button', { name: 'Page 38' }));
  const buttons = within(screen.getByRole('navigation'))
    .getAllByRole('button')
    .filter((b) => /^Page \d+$/.test(b.getAttribute('aria-label') ?? ''));
  expect(buttons.length).toBeLessThanOrEqual(7);
  expect(screen.getByText('…')).toBeVisible();
});

it('masque les commandes inutiles à vide et garde la taille de page distincte', () => {
  const size = vi.fn();
  const { rerender } = render(
    <Pagination
      label="Pagination"
      count={0}
      page={0}
      pageSize={25}
      onPage={vi.fn()}
      resultsId="absent"
      pageSizeOptions={[25, 50, 100]}
      onPageSize={size}
    />,
  );
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('0–0 sur 0');
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '50' } });
  expect(size).toHaveBeenCalledWith(50);
  rerender(
    <Pagination
      label="Pagination"
      count={30}
      page={9}
      pageSize={25}
      onPage={vi.fn()}
      resultsId="absent"
    />,
  );
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
