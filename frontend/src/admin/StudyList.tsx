import { useState } from 'react';
import {
  Button,
  Autocomplete,
  TextField,
  TableSortLabel,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { formatHours } from './formatHours';
import { displayDate } from './project/types';

export interface StudyListRow {
  id: string;
  reference: string;
  title: string;
  park: string;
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
}: {
  rows: StudyListRow[];
  onSelect: (id: string) => void;
  onPoint?: (id: string) => void;
  name?: string;
  skills?: { id: string; label: string }[];
}) {
  const [page, setPage] = useState(0),
    [size, setSize] = useState(25);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [sorts, setSorts] = useState<{ key: string; descending: boolean }[]>(
    [],
  );
  const specialityText = (r: StudyListRow) =>
    r.skill_distribution?.length
      ? r.skill_distribution
          .map(
            (s) =>
              skills.find((k) => k.id === s.skill_id)?.label ??
              'Spécialité non renseignée',
          )
          .join(' · ')
      : 'À qualifier';
  const columns = [
    'Étude / parc',
    'Priorité / statut',
    'Échéance',
    'Charge (h)',
    'Site',
    'Spécialités',
    'Alertes',
  ];
  const text = (r: StudyListRow, key: string): string =>
    ({
      'Étude / parc': `${r.reference} ${r.title} ${r.park}`,
      'Priorité / statut': `${r.priority} ${r.status}`,
      Échéance: `${r.planned_end_date ?? r.requested_end_date} ${displayDate(r.planned_end_date ?? r.requested_end_date)}`,
      'Charge (h)': r.remaining_hours ?? 'Non estimé',
      Site: r.site ?? 'Non renseigné',
      Spécialités: specialityText(r),
      Alertes:
        r.planned_hours === null
          ? 'Sans estimation'
          : r.replanning
            ? 'À replanifier'
            : r.late
              ? 'En retard'
              : 'Aucune alerte',
    })[key] ?? '';
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr');
  const filtered = rows.filter((r) =>
    Object.entries(filters).every(
      ([key, value]) =>
        value.length === 0 ||
        value.some((term) => normalize(text(r, key)).includes(normalize(term))),
    ),
  );
  const ordered = sorts.length
    ? [...filtered].sort((a, b) => {
        for (const sort of sorts) {
          if (
            sort.key === 'Charge (h)' &&
            (a.remaining_hours === null || b.remaining_hours === null)
          ) {
            if (a.remaining_hours === b.remaining_hours) continue;
            return a.remaining_hours === null ? 1 : -1;
          }
          const delta =
            sort.key === 'Charge (h)'
              ? Number(a.remaining_hours) - Number(b.remaining_hours)
              : sort.key === 'Échéance'
                ? (a.planned_end_date ?? a.requested_end_date).localeCompare(
                    b.planned_end_date ?? b.requested_end_date,
                  )
                : text(a, sort.key).localeCompare(text(b, sort.key), 'fr', {
                    numeric: true,
                  });
          if (delta) return sort.descending ? -delta : delta;
        }
        return 0;
      })
    : filtered;
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(ordered.length / size) - 1),
  );
  return (
    <Stack gap={1}>
      <Stack direction="row" gap={1} flexWrap="wrap">
        <Chip label={`${ordered.length} / ${rows.length} étude(s)`} />
        <Button
          onClick={() => {
            setFilters({});
            setSorts([]);
            setPage(0);
          }}
        >
          Réinitialiser les filtres et le tri du tableau
        </Button>
        <Chip
          label={`${rows.filter((r) => r.planned_hours === null).length} sans estimation`}
          variant="outlined"
        />
      </Stack>
      <Typography variant="caption">
        Plusieurs valeurs dans une colonne : l’une ou l’autre. Les filtres des
        différentes colonnes se cumulent. Validez une saisie libre avec Entrée.
      </Typography>
      {!!sorts.length && (
        <Stack direction="row" gap={1} flexWrap="wrap">
          {sorts.map((s, i) => (
            <Chip
              key={s.key}
              label={`${i + 1}. ${s.key} ${s.descending ? '↓' : '↑'}`}
              onDelete={() => {
                setSorts((current) =>
                  current.filter((item) => item.key !== s.key),
                );
                setPage(0);
              }}
            />
          ))}
        </Stack>
      )}
      <Typography variant="caption">
        Les tris se cumulent dans l’ordre des clics. Cliquez pour trier en
        croissant, puis décroissant, puis retirer le tri.
      </Typography>
      <Paper variant="outlined">
        <TableContainer sx={{ maxHeight: 620 }}>
          <Table stickyHeader size="small" aria-label={name}>
            <TableHead>
              <TableRow>
                {columns.map((h) => (
                  <TableCell
                    key={h}
                    sortDirection={
                      sorts.some((s) => s.key === h)
                        ? sorts.find((s) => s.key === h)?.descending
                          ? 'desc'
                          : 'asc'
                        : false
                    }
                  >
                    <Stack gap={1} sx={{ minWidth: 140 }}>
                      <TableSortLabel
                        active={sorts.some((s) => s.key === h)}
                        direction={
                          sorts.find((s) => s.key === h)?.descending
                            ? 'desc'
                            : 'asc'
                        }
                        onClick={() => {
                          setSorts((current) => {
                            const existing = current.find((s) => s.key === h);
                            if (!existing)
                              return [
                                ...current,
                                { key: h, descending: false },
                              ];
                            if (existing.descending)
                              return current.filter((s) => s.key !== h);
                            return current.map((s) =>
                              s.key === h ? { ...s, descending: true } : s,
                            );
                          });
                          setPage(0);
                        }}
                      >
                        {h}
                        {sorts.some((s) => s.key === h) && (
                          <Typography
                            component="span"
                            variant="caption"
                            sx={{ ml: 1 }}
                            aria-label={`Priorité de tri ${sorts.findIndex((s) => s.key === h) + 1}`}
                          >
                            {sorts.findIndex((s) => s.key === h) + 1}
                          </Typography>
                        )}
                      </TableSortLabel>
                      <Autocomplete
                        multiple
                        freeSolo
                        disableCloseOnSelect
                        size="small"
                        options={[
                          ...new Set(
                            rows.flatMap((r) =>
                              h === 'Spécialités'
                                ? specialityText(r).split(' · ')
                                : [text(r, h)],
                            ),
                          ),
                        ].sort((a, b) =>
                          a.localeCompare(b, 'fr', { numeric: true }),
                        )}
                        value={filters[h] ?? []}
                        onChange={(_, values) => {
                          setFilters({ ...filters, [h]: values });
                          setPage(0);
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label={`Filtrer ${h}`}
                            placeholder="Choisir ou saisir"
                          />
                        )}
                      />
                    </Stack>
                  </TableCell>
                ))}
                {onPoint && <TableCell>Action</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {ordered.slice(current * size, (current + 1) * size).map((r) => (
                <TableRow key={r.id} hover>
                  <TableCell sx={{ minWidth: 250, maxWidth: 430 }}>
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
                    <Typography
                      variant="caption"
                      display="block"
                      color="text.secondary"
                    >
                      {r.park}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={600}>{r.priority}</Typography>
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
                  </TableCell>
                  <TableCell
                    sx={{
                      whiteSpace: 'nowrap',
                      color: r.late ? 'error.main' : undefined,
                    }}
                  >
                    {displayDate(r.planned_end_date ?? r.requested_end_date)}
                    {!r.planned_end_date && (
                      <Typography variant="caption" display="block">
                        Date souhaitée · non planifiée
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ minWidth: 140 }}>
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
                  </TableCell>
                  <TableCell>{r.site ?? 'Non renseigné'}</TableCell>
                  <TableCell sx={{ minWidth: 200 }}>
                    {specialityText(r)}
                  </TableCell>
                  <TableCell>
                    <Stack gap={0.5} alignItems="start">
                      {r.planned_hours === null && (
                        <Chip label="Sans estimation" size="small" />
                      )}
                      {!r.late && !r.replanning && r.planned_hours !== null && (
                        <Typography variant="caption">Aucune alerte</Typography>
                      )}
                    </Stack>
                  </TableCell>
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
                  <TableCell colSpan={onPoint ? 8 : 7}>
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
    </Stack>
  );
}
