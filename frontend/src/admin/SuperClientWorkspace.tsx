/** Read-only multi-organization portfolio, external export and review preparation. */
import { downloadBlob } from '../api/download';
import { DetailView } from '../design-system/components';
import { Tabs } from '../design-system/components';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useApi, useDownloadApi } from './api';
import { ClientStudyDetails } from './ClientWorkspace';
import { StudyList } from './StudyList';
import type { ColumnKey } from './studyViews/config';
import { emptyDateFilter, type DateFilter } from './studyViews/temporal';
import { SuperClientReview } from './review/SuperClientReview';
import type { ExternalStudy, ClientReview } from './superClientReviewData';

const jsonSelection = (ids: string[]) => ({
  method: 'POST',
  body: JSON.stringify({ ids }),
});

export function SuperClientWorkspace() {
  const api = useApi(),
    downloadApi = useDownloadApi();
  const [tab, setTab] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [preset, setPreset] = useState<{
    key: number;
    filters: Partial<Record<ColumnKey, string[]>>;
    date: DateFilter;
  }>({ key: 0, filters: {}, date: { ...emptyDateFilter, basis: 'planned' } });
  const portfolio = useQuery({
    queryKey: ['super-client', 'portfolio'],
    queryFn: async ({ signal }) => {
      const items: ExternalStudy[] = [];
      let total = 0;
      do {
        const page = await api<{ items: ExternalStudy[]; total: number }>(
          `/super-client/studies?offset=${items.length}&limit=200`,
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
    queryKey: ['super-client', 'detail', selected],
    enabled: !!selected,
    queryFn: () => api<ExternalStudy>(`/super-client/studies/${selected}`),
  });
  const exportView = useMutation({
    mutationFn: async () => {
      const blob = await downloadApi(
        '/super-client/export',
        jsonSelection(visibleIds),
      );
      downloadBlob(blob, 'portefeuille-externe.csv');
    },
  });
  const review = useMutation({
    mutationFn: () =>
      api<ClientReview>('/super-client/review', jsonSelection(reviewIds)),
    onSuccess: () => setReviewOpen(true),
  });
  const studies = portfolio.data ?? [];
  const inspect = (field: ColumnKey, value: string) => {
    setPreset((old) => ({
      key: old.key + 1,
      filters: { [field]: [value] },
      date: { ...emptyDateFilter, basis: 'planned' },
    }));
    setTab(0);
  };
  const month = (value: string, basis: 'planned' | 'requested') => {
    setPreset((old) => ({
      key: old.key + 1,
      filters: {},
      date: { mode: 'month', basis, from: value, to: '' },
    }));
    setTab(0);
  };
  const counts = (field: 'status' | 'organization' | 'vehicle_park') =>
    Object.entries(
      studies.reduce<Record<string, number>>((result, s) => {
        result[s[field]] = (result[s[field]] ?? 0) + 1;
        return result;
      }, {}),
    ).sort(([a], [b]) => a.localeCompare(b, 'fr'));
  const alerts = Object.entries(
    studies.reduce<Record<string, number>>((result, s) => {
      for (const alert of s.alerts) result[alert] = (result[alert] ?? 0) + 1;
      return result;
    }, {}),
  );
  const months = [
    ...new Set(
      studies.flatMap((s) => [
        s.requested_end_date.slice(0, 7),
        ...(s.communicated_end_date
          ? [s.communicated_end_date.slice(0, 7)]
          : []),
      ]),
    ),
  ].sort();
  const toggle = (id: string) =>
    setReviewIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id],
    );
  return (
    <Stack gap={3}>
      <Typography variant="h5">Suivi transversal des clients</Typography>
      <Alert severity="info">
        Lecture seule · Tous les organismes actifs · Études non terminées. Les
        échéances sont celles communiquées après validation locale.
      </Alert>
      <Tabs
        label="Espace Super Client"
        value={String(tab)}
        onChange={(value) => setTab(Number(value))}
        items={[
          { value: '0', label: 'Portefeuille d’études' },
          { value: '1', label: 'Synthèse des besoins' },
          { value: '2', label: 'Échéancier mensuel' },
        ]}
      >
        {portfolio.isPending && (
          <Typography role="status">Chargement du portefeuille…</Typography>
        )}
        {portfolio.error && (
          <Alert severity="error">{portfolio.error.message}</Alert>
        )}
        {portfolio.data && (
          <>
            {tab === 0 && (
              <Stack gap={2}>
                <Stack direction="row" gap={1} flexWrap="wrap">
                  <Button
                    disabled={
                      !visibleIds.length ||
                      visibleIds.length > 5000 ||
                      exportView.isPending
                    }
                    onClick={() => exportView.mutate()}
                  >
                    Exporter la vue CSV ({visibleIds.length})
                  </Button>
                  <Button
                    disabled={!visibleIds.length}
                    onClick={() => setReviewIds(visibleIds.slice(0, 200))}
                  >
                    Sélectionner la vue pour revue (max. 200)
                  </Button>
                  <Button
                    disabled={
                      !reviewIds.length ||
                      reviewIds.length > 200 ||
                      review.isPending
                    }
                    onClick={() => review.mutate()}
                  >
                    Préparer la revue ({reviewIds.length})
                  </Button>
                  {!!reviewIds.length && (
                    <Button onClick={() => setReviewIds([])}>
                      Vider la sélection
                    </Button>
                  )}
                </Stack>
                {reviewIds.length > 200 && (
                  <Alert severity="warning">
                    Limitez la revue à 200 études.
                  </Alert>
                )}
                {visibleIds.length > 5000 && (
                  <Alert severity="info">
                    Filtrez la vue à 5 000 études maximum pour cet export.
                  </Alert>
                )}
                {exportView.error && (
                  <Alert severity="error">{exportView.error.message}</Alert>
                )}
                {review.error && (
                  <Alert severity="error">{review.error.message}</Alert>
                )}
                <StudyList
                  key={preset.key}
                  external
                  profile="superClient"
                  initialFilters={preset.filters}
                  initialDate={preset.date}
                  rows={studies.map((s) => ({
                    ...s,
                    park: s.vehicle_park,
                    planned_end_date: s.communicated_end_date,
                    remaining_hours: null,
                    planned_hours: null,
                    consumed_hours: '0',
                    replanning: false,
                    followup: s.alerts.join(' · ') || 'Aucune alerte',
                  }))}
                  onSelect={setSelected}
                  onVisibleIds={setVisibleIds}
                  selection={{ ids: reviewIds, toggle }}
                />
              </Stack>
            )}
            {tab === 1 && (
              <Stack gap={2}>
                <Typography variant="h6">
                  {studies.length} études actives ·{' '}
                  {counts('organization').length} organismes
                </Typography>
                {(
                  [
                    ['status', 'Par statut', 'status'],
                    ['organization', 'Par organisme', 'organization'],
                    ['vehicle_park', 'Par parc', 'park'],
                  ] as const
                ).map(([field, label, filter]) => (
                  <Paper key={field} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="h6">{label}</Typography>
                    <Stack
                      direction="row"
                      flexWrap="wrap"
                      gap={1}
                      sx={{ mt: 1 }}
                    >
                      {counts(field).map(([value, count]) => (
                        <Chip
                          key={value}
                          label={`${value} : ${count}`}
                          onClick={() => inspect(filter, value)}
                        />
                      ))}
                    </Stack>
                  </Paper>
                ))}
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6">Alertes de suivi externe</Typography>
                  <Typography variant="body2">
                    Une étude peut cumuler plusieurs alertes. Aucun motif
                    interne de blocage n’est exposé.
                  </Typography>
                  <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>
                    {alerts.map(([label, count]) => (
                      <Chip
                        color="warning"
                        key={label}
                        label={`${label} : ${count}`}
                        onClick={() => inspect('followup', label)}
                      />
                    ))}
                  </Stack>
                  {!alerts.length && (
                    <Typography>Aucune alerte de suivi.</Typography>
                  )}
                </Paper>
              </Stack>
            )}
            {tab === 2 && (
              <Stack gap={2}>
                <Typography variant="h6">
                  Besoins et engagements par mois
                </Typography>
                <Typography>
                  Les colonnes regroupent les mêmes études selon deux dates
                  différentes ; elles ne s’additionnent pas. Cliquez sur un
                  nombre pour examiner les études.
                </Typography>
                <Button
                  onClick={() => {
                    setPreset((old) => ({
                      key: old.key + 1,
                      filters: {},
                      date: {
                        ...emptyDateFilter,
                        basis: 'planned',
                        mode: 'missing',
                      },
                    }));
                    setTab(0);
                  }}
                >
                  Sans échéance communiquée :{' '}
                  {studies.filter((s) => !s.communicated_end_date).length}
                </Button>
                <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
                  <Table aria-label="Échéancier des clients">
                    <caption>Échéancier des clients</caption>
                    <TableHead>
                      <TableRow>
                        <TableCell>Mois</TableCell>
                        <TableCell>Besoins souhaités</TableCell>
                        <TableCell>Échéances communiquées</TableCell>
                        <TableCell>Dont au-delà du besoin</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {months.map((m) => {
                        const wished = studies.filter((s) =>
                          s.requested_end_date.startsWith(m),
                        );
                        const promised = studies.filter((s) =>
                          s.communicated_end_date?.startsWith(m),
                        );
                        return (
                          <TableRow key={m}>
                            <TableCell>
                              {new Date(`${m}-01T12:00:00`).toLocaleDateString(
                                'fr-FR',
                                { month: 'long', year: 'numeric' },
                              )}
                            </TableCell>
                            <TableCell>
                              <Button
                                onClick={() => month(m, 'requested')}
                                aria-label={`Besoins ${m}`}
                              >
                                {wished.length}
                              </Button>
                            </TableCell>
                            <TableCell>
                              <Button
                                onClick={() => month(m, 'planned')}
                                aria-label={`Engagements ${m}`}
                              >
                                {promised.length}
                              </Button>
                            </TableCell>
                            <TableCell>
                              {
                                promised.filter(
                                  (s) =>
                                    s.communicated_end_date! >
                                    s.requested_end_date,
                                ).length
                              }
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {!months.length && (
                        <TableRow>
                          <TableCell colSpan={4}>
                            Aucune échéance à afficher.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Paper>
              </Stack>
            )}
          </>
        )}
      </Tabs>
      <DetailView
        open={!!selected}
        title="Fiche étude"
        hideTitle
        backLabel="Fermer la fiche"
        onClose={() => setSelected(null)}
      >
        {detail.isPending && <Typography>Chargement…</Typography>}
        {detail.error && <Alert severity="error">{detail.error.message}</Alert>}
        {detail.data && (
          <Stack gap={2}>
            <Typography variant="h6">{detail.data.organization}</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
              {detail.data.alerts.map((a) => (
                <Chip color="warning" key={a} label={a} />
              ))}
            </Stack>
            <ClientStudyDetails study={detail.data} />
          </Stack>
        )}
      </DetailView>
      {reviewOpen && review.data && (
        <SuperClientReview
          key={review.data.generated_at}
          review={review.data}
          onClose={() => setReviewOpen(false)}
          onEditSelection={() => {
            setReviewOpen(false);
            setTab(0);
          }}
        />
      )}
    </Stack>
  );
}
