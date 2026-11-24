import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { WorkspaceNavigation } from './WorkspaceNavigation';
import { SiteFrame } from './SiteFrame';

it('structure la page avec un accès rapide vers un contenu unique', () => {
  render(
    <MemoryRouter>
      <SiteFrame>
        <h1>Mon portefeuille</h1>
      </SiteFrame>
    </MemoryRouter>,
  );
  expect(screen.getByRole('banner')).toHaveClass('fr-header');
  expect(screen.getByRole('contentinfo')).toHaveClass('fr-footer');
  expect(screen.getByRole('main')).toHaveAttribute('id', 'contenu');
  expect(
    screen.getByRole('link', { name: 'Aller au contenu' }),
  ).toHaveAttribute('href', '#contenu');
});

it('indique la destination active et replie la navigation après changement de page', () => {
  render(
    <MemoryRouter initialEntries={['/portefeuille']}>
      <WorkspaceNavigation
        label="Mon espace"
        items={[
          { label: 'Portefeuille', to: '/portefeuille' },
          { label: 'Créer une étude', to: '/creation' },
        ]}
      />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: 'Portefeuille' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const toggle = screen.getByRole('button', { name: 'Navigation de l’espace' });
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('link', { name: 'Créer une étude' }));
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('link', { name: 'Créer une étude' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('conserve les actions locales et leur état actif', () => {
  const create = vi.fn();
  render(
    <MemoryRouter>
      <WorkspaceNavigation
        label="Client"
        items={[
          { label: 'Portefeuille', onClick: vi.fn(), active: true },
          { label: 'Créer une étude', onClick: create, active: false },
        ]}
      />
    </MemoryRouter>,
  );
  expect(screen.getByRole('button', { name: 'Portefeuille' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Créer une étude' }));
  expect(create).toHaveBeenCalledOnce();
});
