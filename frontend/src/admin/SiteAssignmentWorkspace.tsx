/** Collect an unsaved study need and request read-only site comparison simulations. */
import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Box,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from './api';
import { blankDemand, studyNatures, useStudyOptions } from './studyFormData';
import { SimulationResults } from './SimulationResults';
import type { CapacityMonth } from './CapacityMonths';
import type { Report } from './ReportWorkspace';

export interface Comparison {
  target_date?: string;
  start_date: string;
  end_date: string;
  park: string;
  park_priority: string;
  study_priority: string;
  client_deadline_exceeded: boolean;
  candidates: {
    site_id: string;
    site: string;
    added_hours: string;
    additional_excess: string;
    missing_capacity: string[];
    uncertain_studies: number;
    before: CapacityMonth[];
    after: CapacityMonth[];
    displacements?: {
      reference: string;
      speciality: string;
      from_month: string;
      to_month: string | null;
      hours: string;
    }[];
    existing_excess?: string;
    deadline_deficit?: string;
    feasibility?: string;
    studies?: Report['studies'];
    budgets?: {
      speciality: string;
      required: string;
      available: string;
      deficit: string;
    }[];
  }[];
}
export function SiteAssignmentWorkspace() {
  const api = useApi();
  const me = useQuery({
    queryKey: ['site-preview-me'],
    queryFn: () => api<{ permissions: string[] }>('/users/me'),
  });
  if (me.error) return <Alert severity="error">{me.error.message}</Alert>;
  if (!me.data) return <Typography>Chargement des droits…</Typography>;
  return me.data.permissions.includes('steering.central') ? (
    <SitePreviewForm />
  ) : (
    <Alert severity="error">Accès non autorisé</Alert>
  );
}
function SitePreviewForm() {
  const api = useApi(),
    options = useStudyOptions();
  const [draft, setDraft] = useState({
    park_id: '',
    priority_id: '',
    nature: '',
    hours: '',
    start_date: blankDemand().start_date,
    requested_end_date: '',
    first_skill: '',
    second_skill: '',
    first_percentage: '50',
    second_percentage: '50',
  });
  const preview = useMutation({
    mutationFn: () =>
      api<Comparison>('/planning/central/site-preview', {
        method: 'POST',
        body: JSON.stringify({
          park_id: draft.park_id,
          priority_id: draft.priority_id,
          nature: draft.nature || null,
          hours: draft.hours,
          start_date: draft.start_date,
          requested_end_date: draft.requested_end_date,
          shares: [
            { skill_id: draft.first_skill, percentage: draft.first_percentage },
            {
              skill_id: draft.second_skill,
              percentage: draft.second_percentage,
            },
          ],
        }),
      }),
  });
  const set = (key: keyof typeof draft, value: string) => {
    const complement =
      value !== '' && Number(value) >= 0 && Number(value) <= 100
        ? String(Math.round((100 - Number(value)) * 100) / 100)
        : '';
    setDraft({
      ...draft,
      [key]: value,
      ...(key === 'first_percentage'
        ? { second_percentage: complement }
        : key === 'second_percentage'
          ? { first_percentage: complement }
          : {}),
    });
    preview.reset();
  };
  const percentagesValid =
    draft.first_percentage !== '' &&
    draft.second_percentage !== '' &&
    Number(draft.first_percentage) + Number(draft.second_percentage) === 100 &&
    draft.first_skill !== draft.second_skill;
  return (
    <Stack gap={2}>
      <Typography variant="h5">
        Simulation d’accueil d’une étude par site
      </Typography>
      <Typography color="text.secondary">
        Décrivez le besoin, puis comparez son impact mensuel sur les capacités
        de chaque site.
      </Typography>
      <Box component="details">
        <summary>Comment lire la simulation ?</summary>
        <Typography variant="body2" sx={{ mt: 1 }}>
          La charge est répartie uniformément sur les jours ouvrés jusqu’à la
          date souhaitée. Les priorités contextualisent la comparaison. Les
          ressources sont agrégées par spécialité et la disponibilité d’un RP
          reste à vérifier localement. Cette simulation ne crée ni ne déplace
          d’étude.
        </Typography>
      </Box>
      {options.error && <Alert severity="error">{options.error.message}</Alert>}
      {options.data && (
        <Stack
          component="form"
          gap={2}
          onSubmit={(e) => {
            e.preventDefault();
            if (percentagesValid) preview.mutate();
          }}
        >
          <Stack
            component="fieldset"
            gap={2}
            disabled={preview.isPending}
            sx={{
              border: 0,
              p: 0,
              m: 0,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              '& > p': { gridColumn: '1 / -1' },
            }}
          >
            <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
              1. Besoin et spécialités
            </Typography>
            {(
              [
                ['park_id', 'Parc', options.data.parks],
                ['priority_id', 'Priorité de l’étude', options.data.priorities],
                ['first_skill', 'Spécialité 1', options.data.skills],
                ['second_skill', 'Spécialité 2', options.data.skills],
              ] as const
            ).map(([key, label, rows]) => (
              <TextField
                key={key}
                select
                required
                label={label}
                value={draft[key]}
                onChange={(e) => set(key, e.target.value)}
              >
                {rows.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {r.label}
                  </MenuItem>
                ))}
              </TextField>
            ))}
            <Typography>
              Priorité du parc :{' '}
              {options.data.parks.find((p) => p.id === draft.park_id)
                ?.priority ?? 'Choisir un parc'}
            </Typography>
            <TextField
              select
              label="Nature de l’étude"
              value={draft.nature}
              onChange={(e) => set('nature', e.target.value)}
            >
              <MenuItem value="">À qualifier</MenuItem>
              {studyNatures.map((n) => (
                <MenuItem key={n} value={n}>
                  {n}
                </MenuItem>
              ))}
            </TextField>
            {(
              [
                ['hours', 'Charge estimée (h)', 1000000],
                ['first_percentage', 'Pourcentage 1', 100],
                ['second_percentage', 'Pourcentage 2', 100],
              ] as const
            ).map(([key, label, max]) => (
              <TextField
                key={key}
                required
                type="number"
                label={label}
                value={draft[key]}
                onChange={(e) => set(key, e.target.value)}
                slotProps={{ htmlInput: { min: 0, max, step: '0.01' } }}
              />
            ))}
            <Typography>
              Deux spécialités distinctes, total obligatoire : 100 %.
            </Typography>
            <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
              2. Calendrier
            </Typography>
            {(
              [
                ['start_date', 'Début'],
                ['requested_end_date', 'Date souhaitée'],
              ] as const
            ).map(([key, label]) => (
              <TextField
                key={key}
                type="date"
                required
                label={label}
                value={draft[key]}
                onChange={(e) => set(key, e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Typography variant="body2">
                Répartition : {draft.first_percentage || '0'} % /{' '}
                {draft.second_percentage || '0'} %
              </Typography>
              <Box
                sx={{
                  height: 12,
                  display: 'flex',
                  borderRadius: 1,
                  overflow: 'hidden',
                  bgcolor: 'action.hover',
                }}
                aria-hidden
              >
                <Box
                  sx={{
                    width: `${Number(draft.first_percentage) || 0}%`,
                    bgcolor: 'primary.main',
                  }}
                />
                <Box
                  sx={{
                    width: `${Number(draft.second_percentage) || 0}%`,
                    bgcolor: 'secondary.main',
                  }}
                />
              </Box>
              <Typography variant="caption">
                Bleu : spécialité 1 · Violet : spécialité 2
              </Typography>
              {(['first', 'second'] as const).map((part) => (
                <Typography key={part} variant="body2">
                  {options.data.skills.find(
                    (s) => s.id === draft[`${part}_skill`],
                  )?.label ??
                    (part === 'first' ? 'Spécialité 1' : 'Spécialité 2')}{' '}
                  : {draft[`${part}_percentage`] || '0'} % ·{' '}
                  {percentagesValid && Number(draft.hours) > 0
                    ? `${((Number(draft.hours) * Number(draft[`${part}_percentage`])) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`
                    : 'Saisissez une charge et une répartition valides'}
                </Typography>
              ))}
            </Box>
            <Button
              variant="contained"
              sx={{ gridColumn: '1 / -1', justifySelf: 'start' }}
              type="submit"
              disabled={!percentagesValid || preview.isPending}
            >
              Comparer les sites
            </Button>
          </Stack>
        </Stack>
      )}
      {preview.isPending && (
        <LinearProgress aria-label="Comparaison en cours" />
      )}
      {preview.error && <Alert severity="error">{preview.error.message}</Alert>}
      {preview.data && (
        <SimulationResults
          result={preview.data}
          updatedAt={preview.submittedAt}
        />
      )}
    </Stack>
  );
}
