import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { DocumentWorkspace } from './DocumentWorkspace';
vi.mock('../auth/context', () => ({
  useAuth: () => ({ user: { access_token: 'test' } }),
}));
it('réserve un numéro après confirmation puis crée une version distincte', async () => {
  const document = {
    id: 'doc',
    can_version: true,
    can_release: true,
    released_at: null,
    number: 'DOC-00000001',
    type_id: 'type',
    type_label: 'Plan',
    reserved_at: '2026-09-01T00:00:00Z',
    versions: [
      {
        id: 'v1',
        version: 1,
        title: 'Plan test',
        description: 'Initial',
        change_reason: 'Création',
        created_at: '2026-09-01T00:00:00Z',
      },
    ],
  };
  let reserved = false;
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    let body: unknown = [];
    if (url.endsWith('/users/me'))
      body = { permissions: ['documents.read', 'documents.manage'] };
    if (url.includes('/studies?'))
      body = {
        items: [{ id: 'study', reference: 'ETU-1', title: 'Étude test' }],
        total: 1,
      };
    if (url.includes('/document-types?'))
      body = {
        items: [{ id: 'type', label: 'Plan', is_active: true }],
        total: 1,
      };
    if (url.endsWith('/documents')) {
      if (init.method === 'POST') reserved = true;
      body = init.method === 'POST' ? document : reserved ? [document] : [];
    }
    if (url.endsWith('/versions')) {
      document.versions.unshift({
        ...document.versions[0],
        id: 'v2',
        version: 2,
        title: 'Plan corrigé',
      });
      body = document;
    }
    return Promise.resolve(new Response(JSON.stringify(body)));
  });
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
      <DocumentWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByLabelText('Étude'));
  fireEvent.click(
    await screen.findByRole('option', { name: 'ETU-1 — Étude test' }),
  );
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Réserver un numéro documentaire',
    }),
  );
  let dialog = await screen.findByRole('dialog');
  fireEvent.mouseDown(within(dialog).getByLabelText(/Type documentaire/));
  fireEvent.click(await screen.findByRole('option', { name: 'Plan' }));
  fireEvent.change(within(dialog).getByLabelText(/Titre du document/), {
    target: { value: 'Plan test' },
  });
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Ajouter une opération' }),
  );
  fireEvent.change(within(dialog).getByLabelText(/Titre opération 1/), {
    target: { value: 'Démonter' },
  });
  fireEvent.change(within(dialog).getByLabelText(/Instructions opération 1/), {
    target: { value: 'Desserrer les vis' },
  });
  fireEvent.change(within(dialog).getByLabelText(/Outillages opération 1/), {
    target: { value: 'Clé\nTournevis' },
  });
  expect(fetchMock.mock.calls.some(([, init]) => init.method === 'POST')).toBe(
    false,
  );
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Nouvelle version de DOC-00000001',
    }),
  );
  dialog = await screen.findByRole('dialog');
  expect(within(dialog).queryByLabelText(/Titre du document/)).toBeNull();
  expect(
    within(dialog).queryByLabelText(/Description documentaire/),
  ).toBeNull();
  expect(within(dialog).queryByLabelText(/Motif/)).toBeNull();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
  await screen.findByText('DOC-00000001 — Plan corrigé');
  const reservation = fetchMock.mock.calls.find(
    ([url, init]) => url.endsWith('/documents') && init.method === 'POST',
  );
  expect(JSON.parse(String(reservation?.[1].body)).content.operations).toEqual([
    {
      title: 'Démonter',
      instructions: 'Desserrer les vis',
      tools: ['Clé', 'Tournevis'],
      controls: [],
    },
  ]);

  const posted = fetchMock.mock.calls.find(([url]) =>
    url.endsWith('/versions'),
  );
  expect(JSON.parse(String(posted?.[1].body))).toMatchObject({
    expected_version: 1,
  });
});

it('le pilote local consulte sans boutons de réservation ou de modification', async () => {
  const fetchMock = vi.fn((url: string) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          url.endsWith('/users/me')
            ? { permissions: ['documents.read'] }
            : url.includes('/studies?')
              ? {
                  items: [{ id: 's', reference: 'ETU', title: 'Étude' }],
                  total: 1,
                }
              : [
                  {
                    id: 'd',
                    number: 'DOC-1',
                    type_label: 'Plan',
                    reserved_at: '2026-01-01',
                    can_release: false,
                    can_version: false,
                    released_at: null,
                    versions: [
                      {
                        id: 'v',
                        version: 1,
                        title: 'Plan test',
                        description: '',
                        change_reason: 'Création',
                        created_at: '2026-01-01',
                      },
                    ],
                  },
                ],
        ),
      ),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <DocumentWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByLabelText('Étude'));
  fireEvent.click(await screen.findByRole('option', { name: 'ETU — Étude' }));
  await screen.findByText('DOC-1 — Plan test');
  expect(
    screen.queryByRole('button', { name: /Réserver|Nouvelle version|Libérer/ }),
  ).not.toBeInTheDocument();
});

it('libère le numéro après motif et confirmation explicite', async () => {
  let released = false;
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    if (url.endsWith('/release')) released = true;
    return Promise.resolve(
      new Response(
        JSON.stringify(
          url.endsWith('/users/me')
            ? { permissions: ['documents.read', 'documents.manage'] }
            : url.includes('/studies?')
              ? {
                  items: [{ id: 's', reference: 'ETU', title: 'Étude' }],
                  total: 1,
                }
              : url.includes('/document-types?')
                ? { items: [], total: 0 }
                : [
                    {
                      id: 'd',
                      number: 'DOC-1',
                      type_label: 'Plan',
                      reserved_at: '2026-01-01',
                      can_release: !released,
                      can_version: !released,
                      released_at: released ? '2026-01-02' : null,
                      release_reason: 'Inutile',
                      versions: [
                        {
                          id: 'v',
                          version: 1,
                          title: 'Plan test',
                          description: '',
                          change_reason: 'Création',
                          created_at: '2026-01-01',
                        },
                      ],
                    },
                  ],
        ),
        { status: init.method === 'POST' ? 200 : 200 },
      ),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <DocumentWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByLabelText('Étude'));
  fireEvent.click(await screen.findByRole('option', { name: 'ETU — Étude' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Libérer DOC-1' }));
  const dialog = await screen.findByRole('dialog');
  expect(
    within(dialog).getByRole('button', { name: 'Confirmer la libération' }),
  ).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText(/Motif de libération/), {
    target: { value: 'Inutile' },
  });
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Confirmer la libération' }),
  );
  await screen.findByText('Numéro libéré — Inutile');
  expect(
    screen.queryByRole('button', { name: 'Libérer DOC-1' }),
  ).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining('/documents/d/release'),
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ reason: 'Inutile' }),
    }),
  );
});

it('demande une confirmation et transmet la révision du circuit de validation', async () => {
  const version = {
    id: 'v1',
    version: 1,
    title: 'Gamme test',
    description: '',
    change_reason: 'Création',
    created_at: '2026-09-01T00:00:00Z',
    status: 'SOUMIS_VALIDATION',
    allowed_actions: ['approve', 'reject'],
    decisions: [],
  };
  const document = {
    id: 'doc',
    number: 'DOC-00000001',
    type_label: 'Gamme',
    versions: [version],
    can_version: false,
    can_release: false,
  };
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    let body: unknown = [];
    if (url.endsWith('/users/me'))
      body = { permissions: ['documents.read', 'documents.validate'] };
    if (url.includes('/studies?'))
      body = {
        items: [{ id: 'study', reference: 'ETU-1', title: 'Étude test' }],
        total: 1,
      };
    if (url.endsWith('/documents')) body = [document];
    if (url.endsWith('/workflow') && init.method === 'POST')
      return Promise.resolve(
        new Response(JSON.stringify({ detail: 'Le document a évolué' }), {
          status: 409,
        }),
      );
    return Promise.resolve(new Response(JSON.stringify(body)));
  });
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
      <DocumentWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByLabelText('Étude'));
  fireEvent.click(
    await screen.findByRole('option', { name: 'ETU-1 — Étude test' }),
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Refuser' }));
  const dialog = await screen.findByRole('dialog');
  const confirm = within(dialog).getByRole('button', {
    name: 'Confirmer la décision',
  });
  expect(confirm).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText(/Commentaire de décision/), {
    target: { value: 'Tolérance à préciser' },
  });
  expect(fetchMock.mock.calls.some(([, init]) => init.method === 'POST')).toBe(
    false,
  );
  fireEvent.click(confirm);
  await screen.findByText('Le document a évolué');
  expect(within(dialog).getByLabelText(/Commentaire de décision/)).toHaveValue(
    'Tolérance à préciser',
  );
  const posted = fetchMock.mock.calls.find(([url]) =>
    url.endsWith('/workflow'),
  );
  expect(JSON.parse(String(posted?.[1].body))).toEqual({
    action: 'reject',
    expected_status: 'SOUMIS_VALIDATION',
    expected_decisions: 0,
    comment: 'Tolérance à préciser',
  });
});

it('enregistre un brouillon incomplet au même indice', async () => {
  const version = {
    id: 'v1',
    version: 1,
    revision: 'a'.repeat(64),
    status: 'BROUILLON',
    title: 'Plan',
    description: '',
    change_reason: 'Création',
    created_at: '2026-09-01',
    allowed_actions: [],
    decisions: [],
  };
  const document = {
    id: 'doc',
    number: 'DOC-1',
    type_label: 'Plan',
    can_edit_draft: true,
    can_version: true,
    versions: [version],
  };
  const fetchMock = vi.fn((url: string, init: RequestInit) =>
    Promise.resolve(
      new Response(
        JSON.stringify(
          url.endsWith('/users/me')
            ? { permissions: ['documents.read', 'documents.manage'] }
            : url.includes('/studies?')
              ? {
                  items: [{ id: 'study', reference: 'ETU', title: 'Étude' }],
                  total: 1,
                }
              : url.includes('/document-types?')
                ? { items: [], total: 0 }
                : init.method === 'PUT'
                  ? document
                  : [document],
        ),
      ),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <DocumentWorkspace />
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(await screen.findByLabelText('Étude'));
  fireEvent.click(await screen.findByRole('option', { name: 'ETU — Étude' }));
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Modifier le brouillon de DOC-1',
    }),
  );
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).queryByLabelText(/Titre du document/)).toBeNull();
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Ajouter une opération' }),
  );
  fireEvent.change(within(dialog).getByLabelText(/Titre opération 1/), {
    target: { value: 'En cours' },
  });
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Enregistrer le brouillon' }),
  );
  await screen.findByText('Document enregistré et historisé.');
  const saved = fetchMock.mock.calls.find(([, init]) => init.method === 'PUT');
  expect(saved?.[0]).toContain('/documents/doc/versions/v1/draft');
  expect(JSON.parse(String(saved?.[1].body))).toMatchObject({
    expected_revision: 'a'.repeat(64),
    content: { operations: [{ title: 'En cours', instructions: '' }] },
  });
  expect(fetchMock.mock.calls.some(([, init]) => init.method === 'POST')).toBe(
    false,
  );
});
