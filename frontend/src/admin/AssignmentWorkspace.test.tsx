import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AssignmentWorkspace } from './AssignmentWorkspace';
import { StudyForm } from './StudyForm';
vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test' } }),
}));
const options = {
  sites: [{ id: 'site', label: 'Bureau A' }],
  sections: [{ id: 'section', site_id: 'site', label: 'Section A' }],
  parks: [{ id: 'park', label: 'Parc A', priority: 'P1' }],
  priorities: [{ id: 'priority', label: 'Priorité haute' }],
  skills: [],
  statuses: [{ id: 'status', label: 'Ouverte' }],
  people: [
    {
      id: 'rp',
      name: 'Responsable A',
      site_id: 'site',
      section_id: 'section',
      specialities: [],
    },
  ],
};
async function select(label: string, option: string) {
  fireEvent.mouseDown(screen.getByLabelText(new RegExp(`^${label}`)));
  fireEvent.click(await screen.findByRole('option', { name: option }));
}
it('simule sans créer puis transmet le besoin et le RP au formulaire complet', async () => {
  const fetchMock = vi.fn((url: string, init: RequestInit) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          url.endsWith('/creation-options')
            ? options
            : url.endsWith('/assignment-preview')
              ? {
                  candidates: [
                    {
                      user_id: 'rp',
                      name: 'Responsable A',
                      section_id: 'section',
                      section: 'Section A',
                      eligible: true,
                      score: '90',
                      skill_score: '50',
                      capacity_score: '40',
                      park_score: '0',
                      reasons: ['Disponible'],
                      first_available: '2030-01-07',
                      projected_finish: '2030-01-11',
                      available_after: '2',
                    },
                  ],
                  warnings: [],
                  capacity_weight: '40',
                  park_weight: '10',
                  start_date: '2030-01-07',
                  end_date: '2030-01-11',
                  remaining: '10',
                }
              : init.method === 'POST'
                ? { reference: 'ETU-TEST' }
                : { permissions: ['assignments.manage'] },
        ),
      ),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      <MemoryRouter initialEntries={['/administration/affectation']}>
        <Routes>
          <Route
            path="/administration/affectation"
            element={<AssignmentWorkspace />}
          />
          <Route
            path="/administration/etudes/nouvelle"
            element={<StudyForm />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByLabelText(/Site \/ bureau/);
  expect(screen.queryByLabelText('Étude à affecter')).not.toBeInTheDocument();
  await select('Site / bureau', 'Bureau A');
  await select('Parc', 'Parc A');
  await select('Priorité de l’étude', 'Priorité haute');
  await select('Priorité du parc', 'P0');
  fireEvent.change(screen.getByLabelText(/Charge estimée/), {
    target: { value: '10' },
  });
  fireEvent.change(screen.getByLabelText(/Date de début/), {
    target: { value: '2030-01-07' },
  });
  fireEvent.change(screen.getByLabelText(/Date de fin souhaitée/), {
    target: { value: '2030-01-11' },
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Calculer les propositions' }),
  );
  const choose = await screen.findByRole('button', {
    name: 'Préparer l’étude avec Responsable A',
  });
  expect(
    fetchMock.mock.calls.filter(
      ([url, init]) => url.endsWith('/studies') && init.method === 'POST',
    ),
  ).toHaveLength(0);
  fireEvent.change(screen.getByLabelText(/Charge estimée/), {
    target: { value: '20' },
  });
  expect(choose).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Charge estimée/), {
    target: { value: '10' },
  });
  fireEvent.click(choose);
  await screen.findByRole('heading', { name: 'Créer une étude' });
  expect(screen.queryByLabelText(/Charge estimée/)).toBeNull();
  expect(
    await screen.findByLabelText(/Responsable de projet/),
  ).toHaveTextContent('Responsable A');
  for (const label of [
    'Intitulé',
    'Description',
    'Client',
    'Bénéficiaire',
    'Contact technique',
    'Prescripteur',
    'Code budgétaire',
  ]) {
    fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), {
      target: { value: 'Valeur test' },
    });
  }
  fireEvent.mouseDown(
    screen.getByRole('combobox', { name: /Nature de l’étude/ }),
  );
  fireEvent.click(await screen.findByRole('option', { name: 'ETO' }));
  expect(screen.queryByLabelText('Statut')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: 'Créer et affecter l’étude' }),
  );
  await screen.findByText(/Étude ETU-TEST créée/);
  const calls = fetchMock.mock.calls.filter(
    ([url, init]) => url.endsWith('/studies') && init.method === 'POST',
  );
  expect(calls).toHaveLength(1);
  const saved = JSON.parse(String(calls[0][1].body));
  expect(saved).toMatchObject({
    site_id: 'site',
    section_id: 'section',
    responsible_id: 'rp',
    planned_hours: null,
    vehicle_park_id: 'park',
    priority_id: 'priority',
    planned_end_date: null,
  });
  expect(saved).not.toHaveProperty('park_priority');
});
