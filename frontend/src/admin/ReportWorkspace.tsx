import { CentralIndicators } from './CentralIndicators';
/**
 * Coordinate study filters, portfolio and workload views using permission-scoped server
 * projections.
 */
import { DetailView } from '../design-system/components';
import { Tabs } from '../design-system/components';
import { MonthWindow } from './studyViews/MonthWindow';
import { PlanFilters } from './studyViews/PlanFilters';
import { defaultMonthRange, inMonthRange } from './studyViews/monthRange';
import {
  dateBounds,
  emptyDateFilter,
  type DateFilter,
} from './studyViews/temporal';
import { StudyReviewWorkflow } from './StudyReviewWorkflow';
import { StudyOverview } from './StudyOverview';
import { StudyAssignment, StudyLifecycle } from './StudyWorkflow';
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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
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
function ReportContent({
  mode = 'plan',
  central = false,
}: {
  mode?: 'plan' | 'overview' | 'indicators';
  central?: boolean;
}) {
  const view = central ? 1 : 0;
  const [dateFilter, setDateFilter] = useState<DateFilter>(emptyDateFilter);
  const [planSort, setPlanSort] = useState<'speciality' | 'site'>('speciality');
  const [monthRange, setMonthRange] = useState(defaultMonthRange);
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
  const bounds = dateBounds(dateFilter);
  const multipleChoice = (key: string, value: string) =>
    [
      'site',
      'section',
      'responsible',
      'park',
      'priority',
      'status',
      'skill',
      'nature',
      'park_priority',
    ].includes(key) && value.startsWith('[');
  const params = {
    ...(mode !== 'overview'
      ? {
          ...Object.fromEntries(
            Object.entries(filters).filter(
              ([key, value]) => !multipleChoice(key, value),
            ),
          ),
          selection: JSON.stringify(
            Object.fromEntries(
              Object.entries(filters)
                .filter(([key, value]) => multipleChoice(key, value))
                .map(([key, value]) => [key, JSON.parse(value) as string[]]),
            ),
          ),
          deadline_basis: dateFilter.basis,
          ...(bounds.after ? { due_after: bounds.after } : {}),
          ...(bounds.before ? { due_before: bounds.before } : {}),
          ...(dateFilter.mode === 'missing' ? { due_missing: 'true' } : {}),
        }
      : {}),
    ...(mode !== 'plan' ? { portfolio: 'true' } : {}),
    ...(mode !== 'plan'
      ? {
          start_date: central && view === 1 ? localDate(today) : start,
          end_date: central && view === 1 ? localDate(today) : end,
        }
      : {}),
  };
  const data = useQuery({
    queryKey: ['planning-report', central, mode, params],
    placeholderData: (previous) => previous,
    queryFn: () =>
      api<Report>(
        `/planning/${central ? 'central/' : ''}${mode === 'plan' ? 'load-plan' : 'overview'}?${new URLSearchParams(Object.entries(params).filter(([, v]) => v))}`,
      ),
    enabled:
      mode === 'plan' ||
      (central && view === 1) ||
      Boolean(start && end && start <= end),
  });
  const indicatorPlan = useQuery({
    queryKey: ['indicator-plan', filters, dateFilter],
    enabled: central && mode === 'indicators',
    queryFn: ({ signal }) => {
      const {
        portfolio: _portfolio,
        start_date: _start,
        end_date: _end,
        ...planParams
      } = params;
      void _portfolio;
      void _start;
      void _end;
      return api<Report>(
        `/planning/central/load-plan?${new URLSearchParams(Object.entries(planParams).filter(([, v]) => v))}`,
        { signal },
      );
    },
  });
  const label = (kind: string, id: string | null) =>
    id === null
      ? 'À affecter'
      : (options.data?.[kind]?.find((o) => o.id === id)?.label ?? id);
  const updateFilter = (key: string, value: string) => {
    if (key === '*') {
      setFilters({});
      return;
    }
    const next = { ...filters, [key]: value };
    if (!value) delete next[key];
    if (key === 'site') {
      delete next.section;
      delete next.responsible;
    }
    if (key === 'section') delete next.responsible;
    setFilters(next);
  };
  if (central && mode === 'indicators')
    return (
      <Stack gap={2}>
        {[options.error, data.error, indicatorPlan.error]
          .filter(Boolean)
          .map((error, i) => (
            <Alert key={i} severity="error">
              {error?.message}
            </Alert>
          ))}
        {data.isFetching && (
          <Typography role="status">Chargement des indicateurs…</Typography>
        )}
        {data.data && (
          <CentralIndicators
            report={data.data}
            plan={indicatorPlan.data}
            skills={options.data?.skill ?? []}
            filters={
              <PlanFilters
                central
                values={filters}
                options={options.data ?? {}}
                onChange={updateFilter}
                date={dateFilter}
                onDate={setDateFilter}
              />
            }
          />
        )}
      </Stack>
    );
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
      {[options.error, data.error].filter(Boolean).map((e, i) => (
        <Alert key={i} severity="error">
          {e?.message}
        </Alert>
      ))}
      {data.isFetching && <Typography role="status">Chargement…</Typography>}
      {data.data && (
        <Paper variant="outlined" sx={{ p: mode === 'plan' ? 0 : 2 }}>
          {mode === 'plan' && (
            <>
              <PlanFilters
                central={central}
                monthControl={
                  <MonthWindow value={monthRange} onChange={setMonthRange} />
                }
                sortControl={
                  central ? (
                    <TextField
                      select
                      size="small"
                      label="Ordre des lignes"
                      value={planSort}
                      sx={{ minWidth: 230 }}
                      onChange={(e) =>
                        setPlanSort(e.target.value as 'speciality' | 'site')
                      }
                    >
                      <MenuItem value="speciality">
                        Spécialité puis site
                      </MenuItem>
                      <MenuItem value="site">Site puis spécialité</MenuItem>
                    </TextField>
                  ) : undefined
                }
                values={filters}
                options={options.data ?? {}}
                onChange={updateFilter}
                date={dateFilter}
                onDate={setDateFilter}
              />
            </>
          )}
          <Stack gap={2} sx={{ p: mode === 'plan' ? 2 : 0 }}>
            {!central && (
              <Typography>
                Période : {data.data.start_date} — {data.data.end_date}
              </Typography>
            )}
            {!central && (
              <>
                <Typography>
                  Consommé total : {data.data.consumed} h · Pointé sur la
                  période : {data.data.consumed_in_period} h · Reste positif
                  connu : {data.data.remaining} h
                </Typography>
              </>
            )}
            {central && (mode === 'plan' || view === 0) && (
              <CentralSummary
                sortBy={planSort}
                updatedAt={data.dataUpdatedAt}
                report={data.data}
                plan={mode === 'plan'}
                monthRange={monthRange}
              />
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
                    {mode === 'plan'
                      ? ` · Charge projetée : ${park.load} h`
                      : ''}{' '}
                    · Études terminées : {park.progress} %
                  </Typography>
                </Paper>
              ))}
            {!central && mode === 'plan' && (
              <>
                <Typography>
                  Le reste à charge est réparti entre les mois couverts par les
                  études. Les filtres limitent la charge ; le filtre de
                  spécialité pondère la capacité par le pourcentage associé. Les
                  dépassements comparent les totaux mensuels, sans diagnostic à
                  la journée.
                </Typography>
                <Box component="details">
                  <summary>Données mensuelles du plan de charges</summary>
                  <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
                    <table>
                      <caption>
                        Charge, capacité et disponibilité par mois
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Mois</th>
                          <th scope="col">Charge (h)</th>
                          <th scope="col">Capacité (h)</th>
                          <th scope="col">Disponible (h)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.data.timeline
                          .filter((d) => inMonthRange(d.month, monthRange))
                          .map((d) => (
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
                <Typography variant="caption">
                  Capacités des personnes sur l’horizon complet de
                  planification.
                </Typography>
                {data.data.people.map((p) => (
                  <Paper key={p.user_id} sx={{ p: 2 }}>
                    <Typography variant="h6">{p.name}</Typography>
                    <Typography>
                      Charge : {p.load} h · Capacité : {p.capacity} h ·
                      Disponible : {p.available} h · Taux :{' '}
                      {p.rate ?? 'Non calculable'} %
                    </Typography>
                    {Number(p.available) < 0 && (
                      <Alert severity="warning">Surcharge</Alert>
                    )}
                  </Paper>
                ))}
              </>
            )}
            {mode === 'overview' && (
              <StudyList
                skills={options.data?.skill ?? []}
                profile={central ? 'central' : 'local'}
                rows={data.data.studies.map((s) => ({
                  ...s,
                  site: label('site', s.site_id),
                  section: label('section', s.section_id),
                }))}
                onSelect={setSelected}
              />
            )}
            {mode === 'overview' &&
              data.data.studies
                .filter((s) => s.id === selected)
                .map((s) => (
                  <DetailView
                    key={s.id}
                    title="Fiche étude"
                    hideTitle
                    backLabel="Fermer la fiche"
                    onClose={() => setSelected(null)}
                  >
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
                      {central && (
                        <StudyReviewWorkflow id={s.id} transferOnly />
                      )}
                    </Paper>
                  </DetailView>
                ))}
            {mode === 'overview' && data.data.studies.length === 0 && (
              <Alert severity="info">
                Aucune étude dans ce périmètre et ces filtres.
              </Alert>
            )}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}

export function ReportWorkspace({
  mode = 'plan',
  central = false,
}: {
  mode?: 'plan' | 'overview' | 'indicators';
  central?: boolean;
}) {
  const [page, setPage] = useState(mode);
  if (!central) return <ReportContent mode={mode} />;
  return (
    <Stack gap={2}>
      <Tabs
        label="Vues du pilotage central"
        value={page}
        onChange={setPage}
        items={[
          { value: 'overview', label: 'Portefeuilles d’études' },
          { value: 'plan', label: 'Plan de charges' },
          { value: 'indicators', label: 'Indicateur' },
        ]}
      >
        <ReportContent central mode={page} />
      </Tabs>
    </Stack>
  );
}
