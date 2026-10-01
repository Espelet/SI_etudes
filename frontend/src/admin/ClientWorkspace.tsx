/**
 * Present the external client portfolio, intake form and study details without internal
 * workload fields.
 */
import { DetailView } from '../design-system/components';
import { WorkspaceNavigation } from '../design-system/WorkspaceNavigation';
import { useState } from 'react';
import { Alert, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useApi } from './api';
import { StudyList } from './StudyList';
import { StudyForm } from './StudyForm';
import { StudyOverview } from './StudyOverview';

export interface ClientStudy {
  id: string;
  reference: string;
  title: string;
  description: string;
  vehicle_park_id: string;
  vehicle_park: string;
  priority_id: string | null;
  priority: string;
  budget_code: string;
  beneficiary: string;
  technical_contact: string;
  requested_end_date: string;
  communicated_end_date: string | null;
  nature: string | null;
  status: string;
  status_code: string;
  created_at: string;
  messages: { comment: string; published_at: string }[];
}
export function ClientStudyDetails({ study }: { study: ClientStudy }) {
  return (
    <StudyOverview external study={{ ...study, park: study.vehicle_park }} />
  );
}

export function ClientWorkspace() {
  const api = useApi();
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const portfolio = useQuery({
    queryKey: ['client-studies', 'portfolio'],
    queryFn: async ({ signal }) => {
      const items: ClientStudy[] = [];
      let total = 0;
      do {
        const page = await api<{ items: ClientStudy[]; total: number }>(
          `/client/studies?offset=${items.length}&limit=200`,
          { signal },
        );
        total = page.total;
        items.push(...page.items);
        if (!page.items.length) break;
      } while (items.length < total);
      return items;
    },
  });
  const detail = useQuery({
    queryKey: ['client-detail', selected],
    queryFn: () => api<ClientStudy>(`/client/studies/${selected}`),
    enabled: !!selected,
  });
  return (
    <Stack gap={3}>
      <WorkspaceNavigation
        label="Espace Client"
        items={[
          {
            label: 'Créer une étude',
            active: creating,
            onClick: () => setCreating(true),
          },
          {
            label: 'Portefeuille d’études',
            active: !creating,
            onClick: () => setCreating(false),
          },
        ]}
      />
      {creating ? (
        <StudyForm external onCreated={(study) => setSelected(study.id)} />
      ) : (
        <>
          <Typography variant="h5">Portefeuille d’études</Typography>
          {portfolio.isPending && (
            <Typography role="status">Chargement du portefeuille…</Typography>
          )}
          {portfolio.error && (
            <Alert severity="error">{portfolio.error.message}</Alert>
          )}
          {portfolio.data && (
            <StudyList
              external
              rows={portfolio.data.map((s) => ({
                ...s,
                id: s.id,
                reference: s.reference,
                title: s.title,
                park: s.vehicle_park,
                nature: s.nature,
                priority: s.priority,
                status: s.status,
                planned_end_date: s.communicated_end_date,
                requested_end_date: s.requested_end_date,
                remaining_hours: null,
                planned_hours: null,
                consumed_hours: '0',
                replanning: false,
              }))}
              onSelect={setSelected}
            />
          )}
        </>
      )}
      <DetailView
        open={!!selected}
        title="Fiche étude"
        hideTitle
        backLabel="Fermer la fiche"
        onClose={() => setSelected(null)}
      >
        <Paper variant="outlined" sx={{ p: 2 }}>
          {detail.error && (
            <Alert severity="error">{detail.error.message}</Alert>
          )}
          {detail.isPending && <Typography>Chargement…</Typography>}
          {detail.data && <ClientStudyDetails study={detail.data} />}
        </Paper>
      </DetailView>
    </Stack>
  );
}
