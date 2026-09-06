import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from './api';
import { blankDemand, studyNatures, useStudyOptions } from './studyFormData';
import { CapacityMonths } from './CapacityMonths';
import type { CapacityMonth } from './CapacityMonths';

interface Comparison {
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
    planned_end_date: '',
    first_skill: '',
    second_skill: '',
    first_percentage: '',
    second_percentage: '',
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
          planned_end_date: draft.planned_end_date || null,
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
    setDraft({ ...draft, [key]: value });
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
      <Typography>
        Renseignez un besoin pour comparer les sites, sans créer ni déplacer
        d’étude. La charge est répartie uniformément sur les jours ouvrés
        jusqu’à la date planifiée, ou la date souhaitée si elle est absente. Les
        ressources sont agrégées par spécialité ; la disponibilité d’un RP reste
        à vérifier localement.
      </Typography>
      <Typography>
        Les priorités de l’étude et du parc contextualisent la discussion. Elles
        ne déplacent pas les travaux existants. Le classement utilise le
        dépassement supplémentaire sur les spécialités demandées.
      </Typography>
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
            sx={{ border: 0, p: 0 }}
          >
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
            {(
              [
                ['start_date', 'Début'],
                ['requested_end_date', 'Date souhaitée'],
                ['planned_end_date', 'Date planifiée'],
              ] as const
            ).map(([key, label]) => (
              <TextField
                key={key}
                type="date"
                required={key !== 'planned_end_date'}
                label={label}
                value={draft[key]}
                onChange={(e) => set(key, e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ))}
            <Button
              type="submit"
              disabled={!percentagesValid || preview.isPending}
            >
              Comparer les sites
            </Button>
          </Stack>
        </Stack>
      )}
      {preview.error && <Alert severity="error">{preview.error.message}</Alert>}
      {preview.data && (
        <>
          <Typography>
            Comparaison du {preview.data.start_date.slice(0, 7)} au{' '}
            {preview.data.end_date.slice(0, 7)} · {preview.data.park} (
            {preview.data.park_priority}) · Priorité :{' '}
            {preview.data.study_priority}
          </Typography>
          {preview.data.client_deadline_exceeded && (
            <Alert severity="warning">
              La date planifiée dépasse la date souhaitée.
            </Alert>
          )}
          {!preview.data.candidates.length && (
            <Typography>Aucun site actif disponible.</Typography>
          )}
          {preview.data.candidates.map((c) => (
            <Paper key={c.site_id} sx={{ p: 2 }}>
              <Typography variant="h6">{c.site}</Typography>
              <Typography>
                Charge ajoutée : {c.added_hours} h · Dépassement supplémentaire
                : {c.additional_excess} h
              </Typography>
              {!!c.missing_capacity.length && (
                <Alert severity="warning">
                  Capacité absente : {c.missing_capacity.join(', ')}
                </Alert>
              )}
              {!!c.uncertain_studies && (
                <Alert severity="warning">
                  Résultat à confirmer : {c.uncertain_studies} étude(s) non
                  ventilée(s) ou non estimée(s).
                </Alert>
              )}
              <Typography>Avant ajout du besoin</Typography>
              <CapacityMonths rows={c.before} />
              <Typography>Après ajout du besoin</Typography>
              <CapacityMonths rows={c.after} />
            </Paper>
          ))}
        </>
      )}
    </Stack>
  );
}
