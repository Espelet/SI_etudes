/**
 * Shared portfolio table with cumulative filters and sorts, profile-specific columns
 * and pagination.
 */
import { Button, Pagination } from '../design-system/components';
import { Badge, Tag } from '../design-system/components';
import { Table as DsfrTable } from '../design-system/components';
import { useEffect, useId, useState } from 'react';
import {
  Autocomplete,
  MenuItem,
  Paper,
  Stack,
  Checkbox,
  TextField,
  Typography,
} from '@mui/material';
import { gapLabel } from './superClientReviewData';
import { formatHours } from './formatHours';
import { displayDate } from './project/types';
import {
  studyColumns,
  studyViews,
  type ColumnKey,
  type StudyProfile,
} from './studyViews/config';
import { FilterMenu } from './studyViews/FilterMenu';
import { DateFilterFields } from './studyViews/DateFilterFields';
import {
  dateFilterLabel,
  emptyDateFilter,
  matchesDate,
  selectedDate,
  type DateFilter,
} from './studyViews/temporal';

export interface StudyListRow {
  id: string;
  reference: string;
  title: string;
  park: string;
  deadline_gap?: number | null;
  last_communication_at?: string | null;
  last_communication?: string;
  client?: string;
  organization?: string;
  followup?: string;
  beneficiary?: string;
  prescriber?: string;
  technical_contact?: string;
  budget_code?: string;
  park_priority?: string | null;
  nature?: string | null;
  priority: string;
  status: string;
  planned_end_date: string | null;
  requested_end_date: string;
  remaining_hours: string | null;
  planned_hours: string | null;
  consumed_hours: string;
  skill_distribution?: { skill_id: string; percentage: string }[];
  responsible?: string;
  site?: string;
  section?: string;
  late?: boolean;
  replanning: boolean;
}

export function StudyList({
  rows,
  onSelect,
  onPoint,
  name = 'Portefeuille d’études',
  skills = [],
  external = false,
  profile,
  initialFilters = {},
  initialDate,
  onVisibleIds,
  selection,
}: {
  initialFilters?: Partial<Record<ColumnKey, string[]>>;
  initialDate?: DateFilter;
  onVisibleIds?: (ids: string[]) => void;
  selection?: { ids: string[]; toggle: (id: string) => void };
  external?: boolean;
  profile?: StudyProfile;
  rows: StudyListRow[];
  onSelect: (id: string) => void;
  onPoint?: (id: string) => void;
  name?: string;
  skills?: { id: string; label: string }[];
}) {
  const config =
    studyViews[
      profile ?? (external ? 'client' : onPoint ? 'project' : 'central')
    ];
  const resultsId = useId();
  const [page, setPage] = useState(0),
    [size, setSize] = useState(25);
  const [filters, setFilters] =
    useState<Partial<Record<ColumnKey, string[]>>>(initialFilters);
  const [extra, setExtra] = useState<ColumnKey>(
    config.extras[0] ?? 'budget_code',
  );
  const [date, setDate] = useState<DateFilter>(initialDate ?? emptyDateFilter);
  const [dateColumns, setDateColumns] = useState<
    Partial<Record<ColumnKey, DateFilter>>
  >({});
  const [sorts, setSorts] = useState<{ key: ColumnKey; descending: boolean }[]>(
    [],
  );
  const speciality = (r: StudyListRow) =>
    r.skill_distribution?.length
      ? r.skill_distribution
          .map(
            (s) =>
              skills.find((k) => k.id === s.skill_id)?.label ??
              'Spécialité non renseignée',
          )
          .join(' · ')
      : 'À qualifier';
  const deadline = (r: StudyListRow) =>
    selectedDate(r.planned_end_date, r.requested_end_date, date.basis);
  const text = (r: StudyListRow, key: ColumnKey): string =>
    ({
      requestedDate: r.requested_end_date,
      communicatedDate: r.planned_end_date ?? 'Non communiquée',
      deadlineGap: gapLabel(r.deadline_gap ?? null),
      lastCommunication: r.last_communication
        ? `${r.last_communication_at ?? ''} ${r.last_communication}`
        : 'Aucun commentaire communiqué',
      organization: r.organization ?? 'Non renseigné',
      followup: r.followup ?? 'Aucune alerte',
      study: `${r.reference} ${r.title}`,
      park: r.park,
      nature: r.nature ?? 'À qualifier',
      priority: r.priority,
      status: r.status,
      deadline: deadline(r) ?? '',
      load: r.remaining_hours ?? 'Non estimé',
      site: r.site ?? 'Non renseigné',
      speciality: speciality(r),
      client: r.client ?? 'Non renseigné',
      beneficiary: r.beneficiary ?? 'Non renseigné',
      prescriber: r.prescriber ?? 'Non renseigné',
      technical_contact: r.technical_contact ?? 'Non renseigné',
      budget_code: r.budget_code ?? 'Non renseigné',
      section: r.section ?? 'À affecter',
      responsible: r.responsible ?? 'À affecter',
    })[key];
  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr');
  const filtered = rows.filter(
    (r) =>
      matchesDate(deadline(r), date) &&
      matchesDate(
        r.requested_end_date,
        dateColumns.requestedDate ?? emptyDateFilter,
      ) &&
      matchesDate(
        r.planned_end_date,
        dateColumns.communicatedDate ?? emptyDateFilter,
      ) &&
      [...config.columns, ...config.extras].every(
        (key) =>
          !filters[key]?.length ||
          filters[key]?.some((term) =>
            normalize(text(r, key)).includes(normalize(term)),
          ),
      ),
  );
  const ordered = [...filtered].sort((a, b) => {
    for (const sort of sorts) {
      const sortValue = (row: StudyListRow): string | number | null => {
        if (sort.key === 'load')
          return row.remaining_hours === null
            ? null
            : Number(row.remaining_hours);
        if (sort.key === 'deadlineGap') return row.deadline_gap ?? null;
        if (sort.key === 'deadline') return deadline(row);
        if (sort.key === 'communicatedDate') return row.planned_end_date;
        if (sort.key === 'lastCommunication')
          return row.last_communication_at
            ? Date.parse(row.last_communication_at)
            : null;
        return text(row, sort.key);
      };
      const av = sortValue(a),
        bv = sortValue(b);
      if (av === null || bv === null) {
        if (av === bv) continue;
        return av === null ? 1 : -1;
      }
      const delta =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'fr', { numeric: true });
      if (delta) return sort.descending ? -delta : delta;
    }
    return 0;
  });
  const visibleIds = JSON.stringify(ordered.map((row) => row.id));
  useEffect(() => {
    onVisibleIds?.(JSON.parse(visibleIds) as string[]);
  }, [visibleIds, onVisibleIds]);
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(ordered.length / size) - 1),
  );
  const sortColumn = (key: ColumnKey, descending: boolean | null) => {
    setSorts((current) =>
      descending === null
        ? current.filter((s) => s.key !== key)
        : current.some((s) => s.key === key)
          ? current.map((s) => (s.key === key ? { key, descending } : s))
          : [...current, { key, descending }],
    );
    setPage(0);
  };
  return (
    <Paper variant="outlined">
      <Stack gap={1} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
          flexWrap="wrap"
        >
          <span className="fr-text--sm">{`${ordered.length} / ${rows.length} étude(s)`}</span>
          {!!config.extras.length && (
            <FilterMenu
              label="Autres critères"
              active={config.extras.some((key) => filters[key]?.length)}
            >
              <TextField
                select
                size="small"
                label="Critère"
                value={extra}
                onChange={(e) => setExtra(e.target.value as ColumnKey)}
              >
                {config.extras.map((key) => (
                  <MenuItem key={key} value={key}>
                    {studyColumns[key].label}
                  </MenuItem>
                ))}
              </TextField>
              <Autocomplete
                multiple
                freeSolo
                disableCloseOnSelect
                options={[...new Set(rows.map((r) => text(r, extra)))].sort()}
                value={filters[extra] ?? []}
                onChange={(_, values) => {
                  setFilters({ ...filters, [extra]: values });
                  setPage(0);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={`Valeurs ${studyColumns[extra].label}`}
                  />
                )}
              />
            </FilterMenu>
          )}
          <Button
            size="sm"
            onClick={() => {
              setFilters({});
              setDate(emptyDateFilter);
              setDateColumns({});
              setSorts([]);
              setPage(0);
            }}
          >
            Réinitialiser les filtres et le tri du tableau
          </Button>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Filtrez depuis les en-têtes. Les filtres des colonnes se cumulent ;
          les valeurs d’une même colonne sont alternatives. Cliquez sur les
          titres pour cumuler les tris.
        </Typography>
        <Stack direction="row" gap={1} flexWrap="wrap">
          {Object.entries(filters).flatMap(([key, values]) =>
            values?.map((value) => (
              <Tag
                kind="removable"
                key={`${key}-${value}`}
                small
                label={`${studyColumns[key as ColumnKey].label} : ${value}`}
                onRemove={() =>
                  setFilters((current) => ({
                    ...current,
                    [key]: current[key as ColumnKey]?.filter(
                      (v) => v !== value,
                    ),
                  }))
                }
              />
            )),
          )}
          {(date.mode !== 'all' || date.basis !== 'effective') && (
            <Tag
              kind="removable"
              small
              label={`${date.basis === 'planned' ? config.confirmedDate : date.basis === 'requested' ? 'Date souhaitée' : 'Échéance affichée'} : ${dateFilterLabel(date)}`}
              onRemove={() => setDate(emptyDateFilter)}
            />
          )}
          {Object.entries(dateColumns)
            .filter(([, value]) => value.mode !== 'all')
            .map(([key, value]) => (
              <Tag
                kind="removable"
                key={key}
                small
                label={`${studyColumns[key as ColumnKey].label} : ${dateFilterLabel(value)}`}
                onRemove={() =>
                  setDateColumns((current) => ({
                    ...current,
                    [key]: emptyDateFilter,
                  }))
                }
              />
            ))}
          {sorts.map((s, i) => (
            <Tag
              kind="removable"
              key={s.key}
              small

              label={`${i + 1}. ${studyColumns[s.key].label} ${s.descending ? '↓' : '↑'}`}
              onRemove={() =>
                setSorts((current) =>
                  current.filter((item) => item.key !== s.key),
                )
              }
            />
          ))}
        </Stack>
      </Stack>

      <DsfrTable
        resultsId={resultsId}
        caption={name}
        compact
        fixedHeader
        maxHeight={620}
      >
        <thead>
          <tr>
            {selection && <th scope="col">Sélection</th>}
            {config.columns.map((key) => (
              <th
                scope="col"
                key={key}
                aria-sort={
                  sorts.some((s) => s.key === key)
                    ? sorts.find((s) => s.key === key)?.descending
                      ? 'descending'
                      : 'ascending'
                    : undefined
                }
              >
                <Stack direction="row" alignItems="center" gap={0.5}>
                  <FilterMenu
                    label={studyColumns[key].label}
                    indicator={
                      sorts.some((s) => s.key === key)
                        ? `${sorts.find((s) => s.key === key)?.descending ? '↓' : '↑'} ${sorts.findIndex((s) => s.key === key) + 1}`
                        : undefined
                    }
                    active={
                      key === 'deadline'
                        ? date.mode !== 'all' || date.basis !== 'effective'
                        : !!filters[key]?.length ||
                          (!!dateColumns[key] &&
                            dateColumns[key]?.mode !== 'all')
                    }
                  >
                    <Stack direction="row" gap={1}>
                      <Button onClick={() => sortColumn(key, false)}>
                        Tri croissant
                      </Button>
                      <Button onClick={() => sortColumn(key, true)}>
                        Tri décroissant
                      </Button>
                    </Stack>
                    {sorts.some((s) => s.key === key) && (
                      <Button onClick={() => sortColumn(key, null)}>
                        Retirer ce tri
                      </Button>
                    )}
                    {key === 'requestedDate' || key === 'communicatedDate' ? (
                      <DateFilterFields
                        fixedBasis
                        value={dateColumns[key] ?? emptyDateFilter}
                        onChange={(next) => {
                          setDateColumns((current) => ({
                            ...current,
                            [key]: next,
                          }));
                          setPage(0);
                        }}
                      />
                    ) : key === 'deadline' ? (
                      <DateFilterFields
                        value={date}
                        confirmedLabel={config.confirmedDate}
                        onChange={(next) => {
                          setDate(next);
                          setPage(0);
                        }}
                      />
                    ) : (
                      <Autocomplete
                        multiple
                        freeSolo
                        disableCloseOnSelect
                        size="small"
                        options={[
                          ...new Set(
                            rows.flatMap((r) =>
                              key === 'speciality'
                                ? speciality(r).split(' · ')
                                : [text(r, key)],
                            ),
                          ),
                        ].sort((a, b) =>
                          a.localeCompare(b, 'fr', { numeric: true }),
                        )}
                        value={filters[key] ?? []}
                        onChange={(_, values) => {
                          setFilters({ ...filters, [key]: values });
                          setPage(0);
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={`Valeurs ${studyColumns[key].label}`}
                            helperText="Choisir une valeur ou saisir puis valider avec Entrée."
                          />
                        )}
                      />
                    )}
                  </FilterMenu>
                </Stack>
              </th>
            ))}
            {onPoint && <th scope="col">Action</th>}
          </tr>
        </thead>
        <tbody>
          {ordered.slice(current * size, (current + 1) * size).map((r) => (
            <tr key={r.id}>
              {selection && (
                <td>
                  <Checkbox
                    checked={selection.ids.includes(r.id)}
                    onChange={() => selection.toggle(r.id)}
                    inputProps={{
                      'aria-label': `Sélectionner ${r.reference}`,
                    }}
                  />
                </td>
              )}
              {config.columns.map((key) => (
                <td
                  key={key}
                  className={
                    key === 'study' ? 'si-study-title-cell' : undefined
                  }
                >
                  {key === 'study' ? (
                    <Button
                      className="si-study-link"
                      priority="tertiary-no-outline"
                      onClick={() => onSelect(r.id)}
                    >
                      {r.reference} — {r.title}
                    </Button>
                  ) : key === 'park' ? (
                    <>
                      {r.park}
                      {r.park_priority && (
                        <Typography variant="caption" display="block">
                          {r.park_priority}
                        </Typography>
                      )}
                    </>
                  ) : key === 'status' ? (
                    <Badge
                      small
                      label={r.status}
                      tone={
                        r.status === 'À replanifier' || r.status === 'Bloquée'
                          ? 'warning'
                          : r.status === 'Terminée'
                            ? 'success'
                            : 'neutral'
                      }
                    />
                  ) : key === 'priority' ? (
                    <Typography fontWeight={600}>{r.priority}</Typography>
                  ) : key === 'deadline' ? (
                    <>
                      <Typography sx={{ whiteSpace: 'nowrap' }}>
                        {deadline(r)
                          ? displayDate(deadline(r)!)
                          : external
                            ? 'Non communiquée'
                            : 'Non planifiée'}
                      </Typography>
                      {date.basis === 'effective' && !r.planned_end_date && (
                        <Typography variant="caption" display="block">
                          {external
                            ? 'Date souhaitée · échéance non communiquée'
                            : 'Date souhaitée · non planifiée'}
                        </Typography>
                      )}
                    </>
                  ) : key === 'requestedDate' || key === 'communicatedDate' ? (
                    <Typography variant="body2">
                      {(
                        key === 'requestedDate'
                          ? r.requested_end_date
                          : r.planned_end_date
                      )
                        ? displayDate(
                            (key === 'requestedDate'
                              ? r.requested_end_date
                              : r.planned_end_date)!,
                          )
                        : 'Non communiquée'}
                    </Typography>
                  ) : key === 'deadlineGap' ? (
                    <Badge
                      small

                      tone={
                        r.deadline_gap == null
                          ? 'neutral'
                          : r.deadline_gap > 0
                            ? 'warning'
                            : 'success'
                      }
                      label={gapLabel(r.deadline_gap ?? null)}
                    />
                  ) : key === 'lastCommunication' ? (
                    <Stack sx={{ minWidth: 180, maxWidth: 260 }}>
                      <Typography variant="caption">
                        {r.last_communication_at
                          ? new Date(
                              r.last_communication_at,
                            ).toLocaleDateString('fr-FR')
                          : 'Aucun commentaire communiqué'}
                      </Typography>
                      <Typography variant="body2">
                        {r.last_communication
                          ? r.last_communication.slice(0, 140) +
                            (r.last_communication.length > 140 ? '…' : '')
                          : ''}
                      </Typography>
                    </Stack>
                  ) : key === 'load' ? (
                    <>
                      <Typography fontWeight={600}>
                        {r.remaining_hours === null
                          ? 'Reste non estimé'
                          : `${formatHours(r.remaining_hours)} h restantes`}
                      </Typography>
                      <Typography variant="caption">
                        {formatHours(r.consumed_hours)} h consommées /{' '}
                        {r.planned_hours === null
                          ? 'non estimé'
                          : `${formatHours(r.planned_hours)} h prévues`}
                      </Typography>
                    </>
                  ) : (
                    text(r, key)
                  )}
                </td>
              ))}
              {onPoint && (
                <td>
                  <Button
                    onClick={() => onPoint(r.id)}
                    aria-label={`Pointer ${r.reference}`}
                  >
                    Pointer cette étude
                  </Button>
                </td>
              )}
            </tr>
          ))}
          {!ordered.length && (
            <tr>
              <td
                colSpan={
                  config.columns.length +
                  (onPoint ? 1 : 0) +
                  (selection ? 1 : 0)
                }
              >
                Aucune étude ne correspond aux filtres.
              </td>
            </tr>
          )}
        </tbody>
      </DsfrTable>

      <Pagination
        label="Pagination du portefeuille"
        resultsId={resultsId}
        count={ordered.length}
        page={current}
        pageSize={size}
        onPage={setPage}
        pageSizeOptions={[25, 50, 100]}
        onPageSize={(next) => {
          setSize(next);
          setPage(0);
        }}
      />
    </Paper>
  );
}
