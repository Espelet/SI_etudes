import { useState } from 'react';
import {
  Alert,
  Box,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useApi, allReferences } from './api';

interface Study {
  id: string;
  reference: string;
  title: string;
  description: string;
  responsible: string;
  section_id: string;
  site_id: string;
  park: string;
  park_priority: string;
  priority: string;
  status: string;
  client: string;
  beneficiary: string;
  technical_contact: string;
  prescriber: string;
  budget_code: string;
  is_rac: boolean;
  is_innovation: boolean;
  required_skill_ids: string[];
  start_date: string;
  requested_end_date: string;
  planned_end_date: string | null;
  planned_hours: string | null;
  consumed_hours: string;
  remaining_hours: string | null;
  progress: string | null;
  projected_hours: string;
  projection_start: string | null;
  projection_end: string | null;
  late: boolean;
  replanning: boolean;
}
interface Report {
  parks: {
    id: string;
    label: string;
    consumed: string;
    remaining: string;
    load: string;
    progress: string;
  }[];
  start_date: string;
  end_date: string;
  studies: Study[];
  indicators: Record<string, number>;
  consumed: string;
  consumed_in_period: string;
  remaining: string;
  people: {
    user_id: string;
    name: string;
    capacity: string;
    load: string;
    available: string;
    rate: string | null;
  }[];
  timeline: {
    day: string;
    load: string;
    capacity: string;
    available: string;
  }[];
}
const selectors = {
  site: 'Site / BE',
  section: 'Section',
  responsible: 'Responsable de projet',
  park: 'Parc',
  priority: 'Priorité étude',
  status: 'Statut',
  skill: 'Spécialité requise',
  park_priority: 'Priorité parc',
  is_rac: 'RAC',
  is_innovation: 'Innovation',
  late: 'En retard',
  replanning: 'À replanifier',
};
const texts = {
  q: 'Recherche',
  reference: 'Référence',
  title: 'Intitulé',
  client: 'Client',
  beneficiary: 'Bénéficiaire',
  prescriber: 'Prescripteur',
  technical_contact: 'Correspondant technique',
  budget_code: 'Imputation budgétaire',
};
const numbers = {
  planned_min: 'Prévu minimum (h)',
  planned_max: 'Prévu maximum (h)',
  consumed_min: 'Consommé minimum (h)',
  consumed_max: 'Consommé maximum (h)',
  remaining_min: 'Reste minimum (h)',
  remaining_max: 'Reste maximum (h)',
};
const dateFilters = {
  starts_after: 'Début étude à partir du',
  starts_before: 'Début étude jusqu’au',
  due_after: 'Échéance à partir du',
  due_before: 'Échéance jusqu’au',
};
const sorting = {
  reference: 'Référence',
  title: 'Intitulé',
  responsible: 'Responsable',
  section: 'Section',
  site: 'Site',
  speciality: 'Spécialité',
  park: 'Parc',
  park_priority: 'Priorité parc',
  priority: 'Priorité étude',
  status: 'Statut',
  client: 'Client',
  beneficiary: 'Bénéficiaire',
  technical_contact: 'Correspondant',
  prescriber: 'Prescripteur',
  budget_code: 'Budget',
  is_rac: 'RAC',
  is_innovation: 'Innovation',
  start_date: 'Début',
  requested_end_date: 'Fin souhaitée',
  planned_end_date: 'Fin planifiée',
  planned_hours: 'Charge prévue',
  consumed_hours: 'Consommé',
  remaining_hours: 'Reste',
  progress: 'Avancement',
};

export function ReportWorkspace({
  mode = 'plan',
}: {
  mode?: 'plan' | 'overview';
}) {
  const api = useApi();
  const today = new Date();
  const localDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [start, setStart] = useState(
    localDate(new Date(today.getFullYear(), today.getMonth(), 1)),
  );
  const [end, setEnd] = useState(
    localDate(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  );
  const [filters, setFilters] = useState<Record<string, string>>({});
  const options = useQuery({
    queryKey: ['planning-options'],
    queryFn: async () => {
      const [site, section, park, skill, priority, status, team] =
        await Promise.all([
          allReferences(api, 'sites'),
          allReferences(api, 'sections'),
          allReferences(api, 'vehicle-parks'),
          allReferences(api, 'skills'),
          api<{ id: string; label: string }[]>('/study-priorities'),
          api<{ id: string; label: string }[]>('/study-statuses'),
          api<{ id: string; name: string }[]>('/planning/team'),
        ]);
      const yesNo = [
        { id: 'true', label: 'Oui' },
        { id: 'false', label: 'Non' },
      ];
      return {
        site,
        section,
        park,
        skill,
        priority,
        status,
        responsible: team.map((p) => ({ id: p.id, label: p.name })),
        park_priority: Array.from({ length: 7 }, (_, i) => ({
          id: `P${i}`,
          label: `P${i}`,
        })),
        is_rac: yesNo,
        is_innovation: yesNo,
        late: yesNo,
        replanning: yesNo,
      } as Record<string, { id: string; label: string }[]>;
    },
  });
  const params = {
    ...filters,
    ...(mode === 'overview' ? { start_date: start, end_date: end } : {}),
  };
  const data = useQuery({
    queryKey: ['planning-report', mode, params],
    queryFn: () =>
      api<Report>(
        `/planning/${mode === 'plan' ? 'load-plan' : 'overview'}?${new URLSearchParams(Object.entries(params).filter(([, v]) => v))}`,
      ),
    enabled: mode === 'plan' || Boolean(start && end && start <= end),
  });
  const field = (key: string, label: string, type = 'text') => (
    <TextField
      key={key}
      label={label}
      type={type}
      value={filters[key] ?? ''}
      onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
      slotProps={type === 'date' ? { inputLabel: { shrink: true } } : undefined}
    />
  );
  const label = (kind: string, id: string) =>
    options.data?.[kind]?.find((o) => o.id === id)?.label ?? id;
  return (
    <Stack gap={3}>
      <Typography variant="h5">
        {mode === 'plan' ? 'Plan de charges' : 'Pilotage'}
      </Typography>
      {mode === 'overview' ? (
        <Stack direction="row" gap={2}>
          <TextField
            label="Début de consultation"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Fin de consultation"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {start > end && (
            <Alert severity="error">La fin doit suivre le début.</Alert>
          )}
        </Stack>
      ) : (
        <Typography>
          Projection à partir d’aujourd’hui, jusqu’à la dernière échéance des
          études du périmètre. Capacité : jours du lundi au vendredi × plafond
          journalier × taux mensuel. Les mois non renseignés valent 100 %.
        </Typography>
      )}
      <Box component="details">
        <summary>Filtres et tri des études</summary>
        <Stack direction="row" gap={2} flexWrap="wrap" sx={{ mt: 2 }}>
          {Object.entries(selectors).map(([key, name]) => (
            <TextField
              key={key}
              select
              label={name}
              sx={{ minWidth: 180 }}
              value={filters[key] ?? ''}
              onChange={(e) =>
                setFilters({ ...filters, [key]: e.target.value })
              }
            >
              <MenuItem value="">Tous</MenuItem>
              {options.data?.[key]?.map((o) => (
                <MenuItem key={o.id} value={o.id}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
          ))}
          {Object.entries(texts).map(([key, name]) => field(key, name))}
          {Object.entries(numbers).map(([key, name]) =>
            field(key, name, 'number'),
          )}
          {Object.entries(dateFilters).map(([key, name]) =>
            field(key, name, 'date'),
          )}
          <TextField
            select
            label="Trier par"
            value={filters.sort ?? 'reference'}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
          >
            {Object.entries(sorting).map(([key, name]) => (
              <MenuItem key={key} value={key}>
                {name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Ordre"
            value={filters.descending ?? 'false'}
            onChange={(e) =>
              setFilters({ ...filters, descending: e.target.value })
            }
          >
            <MenuItem value="false">Croissant</MenuItem>
            <MenuItem value="true">Décroissant</MenuItem>
          </TextField>
        </Stack>
      </Box>
      {[options.error, data.error].filter(Boolean).map((e, i) => (
        <Alert key={i} severity="error">
          {e?.message}
        </Alert>
      ))}
      {data.isFetching && <Typography role="status">Chargement…</Typography>}
      {data.data && (
        <>
          <Typography>
            Période : {data.data.start_date} — {data.data.end_date}
          </Typography>
          <Stack direction="row" gap={2} flexWrap="wrap">
            {Object.entries(data.data.indicators).map(([key, value]) => (
              <Paper key={key} sx={{ p: 2 }}>
                {key} : {value}
              </Paper>
            ))}
          </Stack>
          <Typography>
            Consommé total : {data.data.consumed} h · Pointé sur la période :{' '}
            {data.data.consumed_in_period} h · Reste positif connu :{' '}
            {data.data.remaining} h
          </Typography>
          {data.data.parks?.map((park) => (
            <Paper key={park.id} sx={{ p: 2 }}>
              <Typography variant="h6">Parc : {park.label}</Typography>
              <Typography>
                Consommé : {park.consumed} h · Reste positif connu :{' '}
                {park.remaining} h
                {mode === 'plan' ? ` · Charge projetée : ${park.load} h` : ''} ·
                Études terminées : {park.progress} %
              </Typography>
            </Paper>
          ))}
          {mode === 'plan' && (
            <>
              <Typography>
                Le reste des études est réparti sur les jours du lundi au
                vendredi. Les retards sont reportés au premier jour ouvré à
                venir. Les filtres limitent la charge ; le filtre de spécialité
                pondère la capacité par le pourcentage associé.
              </Typography>
              <Box component="details">
                <summary>Données chronologiques du plan de charges</summary>
                <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Charge (h)</th>
                        <th>Capacité (h)</th>
                        <th>Disponible (h)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.timeline.map((d) => (
                        <tr key={d.day}>
                          <td>{d.day}</td>
                          <td>{d.load}</td>
                          <td>{d.capacity}</td>
                          <td>{d.available}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              </Box>
              {data.data.people.map((p) => (
                <Paper key={p.user_id} sx={{ p: 2 }}>
                  <Typography variant="h6">{p.name}</Typography>
                  <Typography>
                    Charge : {p.load} h · Capacité : {p.capacity} h · Disponible
                    : {p.available} h · Taux : {p.rate ?? 'Non calculable'} %
                  </Typography>
                  {Number(p.available) < 0 && (
                    <Alert severity="warning">Surcharge</Alert>
                  )}
                </Paper>
              ))}
            </>
          )}
          {data.data.studies.map((s) => (
            <Paper key={s.id} sx={{ p: 2 }} variant="outlined">
              <Typography variant="h6">
                {s.reference} — {s.title}
              </Typography>
              <Typography>
                {s.responsible} · {label('site', s.site_id)} ·{' '}
                {label('section', s.section_id)} · {s.park} ({s.park_priority})
                · {s.priority} · {s.status}
              </Typography>
              <Typography>
                Prévu : {s.planned_hours ?? 'Non estimé'} h · Consommé :{' '}
                {s.consumed_hours} h · Reste :{' '}
                {s.remaining_hours ?? 'Non estimé'} h · Avancement :{' '}
                {s.progress ?? 'Non calculable'} %
              </Typography>
              <Typography>
                Début : {s.start_date} · Fin souhaitée : {s.requested_end_date}{' '}
                · Fin planifiée : {s.planned_end_date ?? 'Non renseignée'}
              </Typography>
              {s.planned_hours === null && (
                <Alert severity="warning">
                  Sans estimation : charge incomplète
                </Alert>
              )}
              {s.replanning && (
                <Alert severity="warning">
                  À replanifier{s.late ? ' — En retard' : ''}
                </Alert>
              )}
              <Box component="details">
                <summary>Fiche étude</summary>
                <Typography>{s.description}</Typography>
                <Typography>
                  Client : {s.client} · Bénéficiaire : {s.beneficiary} ·
                  Prescripteur : {s.prescriber} · Contact :{' '}
                  {s.technical_contact}
                </Typography>
                <Typography>
                  Budget : {s.budget_code} · RAC : {s.is_rac ? 'Oui' : 'Non'} ·
                  Innovation : {s.is_innovation ? 'Oui' : 'Non'} · Spécialités :{' '}
                  {s.required_skill_ids
                    .map((id) => label('skill', id))
                    .join(', ')}
                </Typography>
                {mode === 'plan' && (
                  <Typography>
                    Projection : {s.projected_hours} h du {s.projection_start}{' '}
                    au {s.projection_end}
                  </Typography>
                )}
              </Box>
            </Paper>
          ))}
          {data.data.studies.length === 0 && (
            <Alert severity="info">
              Aucune étude dans ce périmètre et ces filtres.
            </Alert>
          )}
        </>
      )}
    </Stack>
  );
}
