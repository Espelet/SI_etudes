import { useEffect, useState } from 'react';
import {
  Autocomplete,
  MenuItem,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  Checkbox,
  TablePagination,
  TableRow,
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
          <Typography variant="subtitle1">{name}</Typography>
          <Chip label={`${ordered.length} / ${rows.length} étude(s)`} />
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
            size="small"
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
              <Chip
                key={`${key}-${value}`}
                size="small"
                label={`${studyColumns[key as ColumnKey].label} : ${value}`}
                onDelete={() =>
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
            <Chip
              size="small"
              label={`${date.basis === 'planned' ? config.confirmedDate : date.basis === 'requested' ? 'Date souhaitée' : 'Échéance affichée'} : ${dateFilterLabel(date)}`}
              onDelete={() => setDate(emptyDateFilter)}
            />
          )}
          {Object.entries(dateColumns)
            .filter(([, value]) => value.mode !== 'all')
            .map(([key, value]) => (
              <Chip
                key={key}
                size="small"
                label={`${studyColumns[key as ColumnKey].label} : ${dateFilterLabel(value)}`}
                onDelete={() =>
                  setDateColumns((current) => ({
                    ...current,
                    [key]: emptyDateFilter,
                  }))
                }
              />
            ))}
          {sorts.map((s, i) => (
            <Chip
              key={s.key}
              size="small"
              variant="outlined"
              label={`${i + 1}. ${studyColumns[s.key].label} ${s.descending ? '↓' : '↑'}`}
              onDelete={() =>
                setSorts((current) =>
                  current.filter((item) => item.key !== s.key),
                )
              }
            />
          ))}
        </Stack>
      </Stack>
      <TableContainer sx={{ maxHeight: 620 }}>
        <Table stickyHeader size="small" aria-label={name}>
          <TableHead>
            <TableRow>
              {selection && <TableCell>Sélection</TableCell>}
              {config.columns.map((key) => (
                <TableCell
                  key={key}
                  sortDirection={
                    sorts.some((s) => s.key === key)
                      ? sorts.find((s) => s.key === key)?.descending
                        ? 'desc'
                        : 'asc'
                      : false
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
                </TableCell>
              ))}
              {onPoint && <TableCell>Action</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {ordered.slice(current * size, (current + 1) * size).map((r) => (
              <TableRow key={r.id} hover>
                {selection && (
                  <TableCell>
                    <Checkbox
                      checked={selection.ids.includes(r.id)}
                      onChange={() => selection.toggle(r.id)}
                      inputProps={{
                        'aria-label': `Sélectionner ${r.reference}`,
                      }}
                    />
                  </TableCell>
                )}
                {config.columns.map((key) => (
                  <TableCell
                    key={key}
                    sx={
                      key === 'study'
                        ? { minWidth: 240, maxWidth: 400 }
                        : undefined
                    }
                  >
                    {key === 'study' ? (
                      <Button
                        sx={{
                          textAlign: 'left',
                          textTransform: 'none',
                          justifyContent: 'start',
                          p: 0,
                        }}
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
                      <Chip
                        size="small"
                        label={r.status}
                        color={
                          r.status === 'À replanifier' || r.status === 'Bloquée'
                            ? 'warning'
                            : r.status === 'Terminée'
                              ? 'success'
                              : 'default'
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
                    ) : key === 'requestedDate' ||
                      key === 'communicatedDate' ? (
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
                      <Chip
                        size="small"
                        variant="outlined"
                        color={
                          r.deadline_gap == null
                            ? 'default'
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
                  </TableCell>
                ))}
                {onPoint && (
                  <TableCell>
                    <Button
                      onClick={() => onPoint(r.id)}
                      aria-label={`Pointer ${r.reference}`}
                    >
                      Pointer cette étude
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {!ordered.length && (
              <TableRow>
                <TableCell
                  colSpan={
                    config.columns.length +
                    (onPoint ? 1 : 0) +
                    (selection ? 1 : 0)
                  }
                >
                  Aucune étude ne correspond aux filtres.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={ordered.length}
        page={current}
        rowsPerPage={size}
        rowsPerPageOptions={[25, 50, 100]}
        onPageChange={(_, n) => setPage(n)}
        onRowsPerPageChange={(e) => {
          setSize(Number(e.target.value));
          setPage(0);
        }}
        labelRowsPerPage="Études par page"
        labelDisplayedRows={({ from, to, count }) =>
          `${from}–${to} sur ${count}`
        }
        getItemAriaLabel={(type) =>
          type === 'next' ? 'Page suivante' : 'Page précédente'
        }
      />
    </Paper>
  );
}
