import { StudyReviewWorkflow } from './StudyReviewWorkflow';
import { StudyOverview } from './StudyOverview';
import { StudyAssignment, StudyLifecycle } from './StudyWorkflow';
import { useState } from 'react';
import {
  Alert,
  Button,
  Drawer,
  Tab,
  Tabs,
  Box,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
import { ActiveFilters } from './ActiveFilters';
import { StudyList } from './StudyList';
import { CentralSummary } from './CentralSummary';
import type { CapacityMonth } from './CapacityMonths';
import { StudyDistribution } from './StudyDistribution';
import type { StudyShare } from './StudyDistribution';
import { studyNatures } from './studyFormData';
import type { StudyOptions } from './studyFormData';

interface Study {
  id: string;
  reference: string;
  title: string;
  description: string;
  responsible: string;
  section_id: string | null;
  responsible_id?: string | null;
  site_id: string;
  park: string;
  park_priority: string;
  priority: string;
  priority_rank?: number | null;
  status: string;
  status_code?: string;
  block_reason?: string;
  client: string;
  beneficiary: string;
  technical_contact: string;
  prescriber: string;
  budget_code: string;
  nature?: string | null;
  is_rac: boolean;
  is_innovation: boolean;
  skill_distribution?: StudyShare[];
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
interface CentralGroup {
  id: string;
  label: string;
  studies: number;
  late: number;
  replanning: number;
  consumed: string;
  remaining: string;
  load: string;
  capacity: string;
  overload: string;
}
export interface SiteAnalysis extends CentralGroup {
  site_id: string;
  site: string;
  uncertain_studies: number;
}
export interface Report {
  capacity_months?: CapacityMonth[];
  site_specialities?: SiteAnalysis[];
  site_parks?: SiteAnalysis[];
  site_natures?: SiteAnalysis[];
  sites?: CentralGroup[];
  specialities?: CentralGroup[];
  capacity?: string;
  overloaded_people?: number;
  overloaded_months?: number;
  parks: {
    late?: number;
    replanning?: number;
    priority?: string;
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
    month: string;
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
  nature: 'Nature de l’étude',
  is_rac: 'RAC',
  is_innovation: 'Innovation',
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
  nature: 'Nature de l’étude',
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

function ReportContent({
  mode = 'plan',
  central = false,
}: {
  mode?: 'plan' | 'overview';
  central?: boolean;
}) {
  const [view, setView] = useState(central ? 1 : 0);
  const [selected, setSelected] = useState<string | null>(null);
  const api = useApi();
  const me = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () =>
      api<{ permissions: string[]; effective_role_code?: string }>('/users/me'),
  });
  const cache = useQueryClient();
  const classify = useMutation({
    mutationFn: ({ id, nature }: { id: string; nature: string }) =>
      api(`/studies/${id}/nature`, {
        method: 'PATCH',
        body: JSON.stringify({ nature: nature || null }),
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['planning-report'] }),
  });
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
      const scoped = await api<StudyOptions>('/planning/filter-options');
      const {
        sites: site,
        sections: section,
        parks: park,
        skills: skill,
        priorities: priority,
        statuses: status,
        people: team,
      } = scoped;
      const yesNo = [
        { id: 'true', label: 'Oui' },
        { id: 'false', label: 'Non' },
      ];
      return {
        site,
        section,
        park: park.map((p) => ({
          ...p,
          label: `${p.label} (${p.priority ?? 'Priorité non renseignée'})`,
        })),
        skill,
        priority,
        status,
        responsible: team.map((p) => ({
          id: p.id,
          label: p.name,
          site_id: p.site_id,
          section_id: p.section_id,
        })),
        park_priority: Array.from({ length: 7 }, (_, i) => ({
          id: `P${i}`,
          label: `P${i}`,
        })),
        nature: studyNatures.map((n) => ({ id: n, label: n })),
        is_rac: yesNo,
        is_innovation: yesNo,
        late: yesNo,
        replanning: yesNo,
        finished: [
          { id: 'true', label: 'Terminées' },
          { id: 'false', label: 'En cours' },
        ],
      } as Record<
        string,
        {
          id: string;
          label: string;
          site_id?: string | null;
          section_id?: string | null;
        }[]
      >;
    },
  });
  const params = {
    ...filters,
    ...(central && view === 1 && mode === 'overview'
      ? { portfolio: 'true' }
      : {}),
    ...(mode === 'overview'
      ? {
          start_date: central && view === 1 ? localDate(today) : start,
          end_date: central && view === 1 ? localDate(today) : end,
        }
      : {}),
  };
  const data = useQuery({
    queryKey: ['planning-report', central, mode, params],
    queryFn: () =>
      api<Report>(
        `/planning/${central ? 'central/' : ''}${mode === 'plan' ? 'load-plan' : 'overview'}?${new URLSearchParams(Object.entries(params).filter(([, v]) => v))}`,
      ),
    enabled:
      mode === 'plan' ||
      (central && view === 1) ||
      Boolean(start && end && start <= end),
  });
  const primary = central
    ? ['site', 'park', 'nature', 'priority']
    : ['site', 'section', 'responsible', 'park', 'status', 'priority', 'skill'];
  const field = (key: string, label: string, type = 'text') => (
    <TextField
      key={key}
      label={label}
      type={type}
      value={filters[key] ?? ''}
      onChange={(e) => updateFilter(key, e.target.value)}
      slotProps={type === 'date' ? { inputLabel: { shrink: true } } : undefined}
    />
  );
  const label = (kind: string, id: string | null) =>
    id === null
      ? 'À affecter'
      : (options.data?.[kind]?.find((o) => o.id === id)?.label ?? id);
  const updateFilter = (key: string, value: string) => {
    const next = { ...filters, [key]: value };
    if (!value) delete next[key];
    if (key === 'site') {
      delete next.section;
      delete next.responsible;
    }
    if (key === 'section') delete next.responsible;
    setFilters(next);
  };
  return (
    <Stack gap={3}>
      <Typography variant="h5">
        {mode === 'plan' ? 'Plan de charges' : 'Pilotage'}
      </Typography>
      {mode === 'overview' ? (
        central && view === 1 ? null : (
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
        )
      ) : central ? null : (
        <Typography>
          Projection à partir d’aujourd’hui, jusqu’à la fin du mois de la
          dernière échéance des études du périmètre. Capacité : jours du lundi
          au vendredi × plafond journalier × taux mensuel. Les mois non
          renseignés valent 100 %.
        </Typography>
      )}
      <Stack gap={2}>
        <Stack direction="row" gap={2} flexWrap="wrap">
          {!central && field('q', 'Recherche')}
          {primary
            .map((key) => [
              key,
              key === 'site'
                ? 'Site / BE'
                : selectors[key as keyof typeof selectors],
            ])
            .map(([key, name]) => (
              <TextField
                key={key}
                select
                label={name}
                sx={{ minWidth: 180 }}
                value={filters[key] ?? ''}
                onChange={(e) => updateFilter(key, e.target.value)}
              >
                <MenuItem value="">Tous</MenuItem>
                {options.data?.[key]
                  ?.filter(
                    (o) =>
                      (!['section', 'responsible'].includes(key) ||
                        !filters.site ||
                        o.site_id === filters.site) &&
                      (key !== 'responsible' ||
                        !filters.section ||
                        o.section_id === filters.section),
                  )
                  .map((o) => (
                    <MenuItem key={o.id} value={o.id}>
                      {o.label}
                    </MenuItem>
                  ))}
              </TextField>
            ))}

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
        {!(central && mode === 'plan') && (
          <Stack direction="row" gap={1} flexWrap="wrap">
            {options.data?.status.map((s) => (
              <Button
                key={s.id}
                variant={filters.status === s.id ? 'contained' : 'outlined'}
                onClick={() =>
                  updateFilter('status', filters.status === s.id ? '' : s.id)
                }
              >
                {s.label}
              </Button>
            ))}
          </Stack>
        )}
        <ActiveFilters
          values={filters}
          label={(key, value) =>
            `${({ ...selectors, ...texts, ...numbers, ...dateFilters } as Record<string, string>)[key] ?? key} : ${label(key, value)}`
          }
          remove={(key) => updateFilter(key, '')}
          reset={() => setFilters({})}
        />
        <Box component="details">
          <summary>Filtres avancés</summary>
          <Stack direction="row" gap={2} flexWrap="wrap" sx={{ mt: 2 }}>
            {Object.entries(selectors)
              .filter(([key]) => !primary.includes(key))
              .map(([key, name]) => (
                <TextField
                  key={key}
                  select
                  label={name}
                  sx={{ minWidth: 180 }}
                  value={filters[key] ?? ''}
                  onChange={(e) => updateFilter(key, e.target.value)}
                >
                  <MenuItem value="">Tous</MenuItem>
                  {options.data?.[key]
                    ?.filter(
                      (o) =>
                        (!['section', 'responsible'].includes(key) ||
                          !filters.site ||
                          o.site_id === filters.site) &&
                        (key !== 'responsible' ||
                          !filters.section ||
                          o.section_id === filters.section),
                    )
                    .map((o) => (
                      <MenuItem key={o.id} value={o.id}>
                        {o.label}
                      </MenuItem>
                    ))}
                </TextField>
              ))}

            {Object.entries(texts)
              .filter(([key]) => key !== 'q')
              .map(([key, name]) => field(key, name))}
            {Object.entries(numbers).map(([key, name]) =>
              field(key, name, 'number'),
            )}
            {Object.entries(dateFilters).map(([key, name]) =>
              field(key, name, 'date'),
            )}
          </Stack>
        </Box>
      </Stack>
      {[options.error, data.error].filter(Boolean).map((e, i) => (
        <Alert key={i} severity="error">
          {e?.message}
        </Alert>
      ))}
      {data.isFetching && <Typography role="status">Chargement…</Typography>}
      {data.data && (
        <>
          {!central && (
            <Typography>
              Période : {data.data.start_date} — {data.data.end_date}
            </Typography>
          )}
          {!central && (
            <>
              <Stack direction="row" gap={2} flexWrap="wrap">
                {Object.entries(data.data.indicators).map(([key, value]) => (
                  <Button
                    key={key}
                    variant="outlined"
                    disabled={
                      ![
                        'ouvertes',
                        'à planifier',
                        'en cours',
                        'à replanifier',
                        'bloquées',
                        'terminées',
                        'non terminées',
                      ].includes(key)
                    }
                    onClick={() => {
                      const names: Record<string, string> = {
                        ouvertes: 'Ouvert',
                        'à planifier': 'À planifier',
                        'en cours': 'En cours',
                        'à replanifier': 'À replanifier',
                        bloquées: 'Bloquée',
                        terminées: 'Terminée',
                        'non terminées': 'En cours',
                      };
                      const criterion = 'status';
                      const selectedValue =
                        options.data?.status.find((s) => s.label === names[key])
                          ?.id ?? '';
                      updateFilter(
                        criterion,
                        filters[criterion] === selectedValue
                          ? ''
                          : selectedValue,
                      );
                      if (central && mode === 'overview') setView(1);
                    }}
                  >
                    {key === 'non terminées' ? 'En cours' : key} : {value}
                  </Button>
                ))}
              </Stack>
              <Typography>
                Consommé total : {data.data.consumed} h · Pointé sur la période
                : {data.data.consumed_in_period} h · Reste positif connu :{' '}
                {data.data.remaining} h
              </Typography>
            </>
          )}
          {central && (mode === 'plan' || view === 0) && (
            <CentralSummary report={data.data} plan={mode === 'plan'} />
          )}
          {classify.error && (
            <Alert severity="error">{classify.error.message}</Alert>
          )}
          {!central &&
            data.data.parks?.map((park) => (
              <Paper key={park.id} sx={{ p: 2 }}>
                <Typography variant="h6">Parc : {park.label}</Typography>
                {central && (
                  <Typography>
                    Priorité : {park.priority} · Retards : {park.late} · À
                    replanifier : {park.replanning}
                  </Typography>
                )}
                <Typography>
                  Consommé : {park.consumed} h · Reste positif connu :{' '}
                  {park.remaining} h
                  {mode === 'plan' ? ` · Charge projetée : ${park.load} h` : ''}{' '}
                  · Études terminées : {park.progress} %
                </Typography>
              </Paper>
            ))}
          {!central && mode === 'plan' && (
            <>
              <Typography>
                Le reste à charge est réparti entre les mois couverts par les
                études. Les filtres limitent la charge ; le filtre de spécialité
                pondère la capacité par le pourcentage associé. Les dépassements
                comparent les totaux mensuels, sans diagnostic à la journée.
              </Typography>
              <Box component="details">
                <summary>Données mensuelles du plan de charges</summary>
                <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Mois</th>
                        <th>Charge (h)</th>
                        <th>Capacité (h)</th>
                        <th>Disponible (h)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.timeline.map((d) => (
                        <tr key={d.month}>
                          <td>{d.month.slice(0, 7)}</td>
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
          {(!central || (mode === 'overview' && view === 1)) && (
            <StudyList
              skills={options.data?.skill ?? []}
              key={JSON.stringify(params)}
              rows={data.data.studies.map((s) => ({
                ...s,
                site: label('site', s.site_id),
                section: label('section', s.section_id),
              }))}
              onSelect={setSelected}
            />
          )}
          {(!central || (mode === 'overview' && view === 1)) &&
            data.data.studies
              .filter((s) => s.id === selected)
              .map((s) => (
                <Drawer
                  key={s.id}
                  anchor="right"
                  open
                  onClose={() => setSelected(null)}
                  PaperProps={{ sx: { width: { xs: '95vw', sm: 820 }, p: 2 } }}
                >
                  <Button onClick={() => setSelected(null)}>
                    Fermer la fiche
                  </Button>
                  <Paper key={s.id} sx={{ p: 2 }} variant="outlined">
                    <StudyReviewWorkflow id={s.id} />
                    {central && (
                      <StudyLifecycle
                        key={`${s.id}:${s.status}`}
                        id={s.id}
                        central={central}
                        status={s.status}
                        reason={s.block_reason}
                      />
                    )}
                    {!central &&
                      me.data?.permissions.includes('assignments.manage') && (
                        <StudyAssignment
                          key={`${s.id}:${s.responsible_id}`}
                          id={s.id}
                          site={s.site_id}
                          section={s.section_id}
                          responsible={s.responsible_id}
                          required={s.required_skill_ids}
                        />
                      )}
                    <StudyOverview
                      study={{ ...s }}
                      labels={{
                        site: label('site', s.site_id),
                        section: label('section', s.section_id),
                      }}
                      skills={options.data?.skill ?? []}
                    />
                    <Box component="details">
                      <summary>
                        Modifier la classification et la ventilation
                      </summary>
                      <StudyDistribution
                        key={`${s.id}:${JSON.stringify(s.skill_distribution)}`}
                        id={s.id}
                        shares={s.skill_distribution ?? []}
                        required={s.required_skill_ids}
                        remaining={s.remaining_hours}
                        skills={options.data?.skill ?? []}
                        editable={
                          me.data?.permissions?.includes(
                            'studies.distribute',
                          ) ?? false
                        }
                      />
                      {central && (
                        <TextField
                          select
                          label={`Nature de ${s.reference}`}
                          value={s.nature ?? ''}
                          disabled={classify.isPending}
                          onChange={(e) =>
                            classify.mutate({
                              id: s.id,
                              nature: e.target.value,
                            })
                          }
                        >
                          <MenuItem value="">À qualifier</MenuItem>
                          {studyNatures.map((n) => (
                            <MenuItem key={n} value={n}>
                              {n}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    </Box>
                    {central && <StudyReviewWorkflow id={s.id} transferOnly />}
                  </Paper>
                </Drawer>
              ))}
          {(!central || (mode === 'overview' && view === 1)) &&
            data.data.studies.length === 0 && (
              <Alert severity="info">
                Aucune étude dans ce périmètre et ces filtres.
              </Alert>
            )}
        </>
      )}
    </Stack>
  );
}

export function ReportWorkspace({
  mode = 'plan',
  central = false,
}: {
  mode?: 'plan' | 'overview';
  central?: boolean;
}) {
  const [page, setPage] = useState(mode);
  if (!central) return <ReportContent mode={mode} />;
  return (
    <Stack gap={2}>
      <Tabs
        value={page}
        onChange={(_, next: 'plan' | 'overview') => setPage(next)}
        aria-label="Vues du pilotage central"
      >
        <Tab value="overview" label="Portefeuilles d’études" />
        <Tab value="plan" label="Plan de charges" />
      </Tabs>
      <ReportContent central mode={page} />
    </Stack>
  );
}
