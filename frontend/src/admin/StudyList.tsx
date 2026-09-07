import { useState } from 'react';
import {
  Button,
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
}: {
  rows: StudyListRow[];
  onSelect: (id: string) => void;
  onPoint?: (id: string) => void;
  name?: string;
}) {
  const [page, setPage] = useState(0),
    [size, setSize] = useState(25);
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / size) - 1),
  );
  const showOwner = rows.some((r) => r.responsible !== undefined);
  return (
    <Stack gap={1}>
      <Stack direction="row" gap={1} flexWrap="wrap">
        <Chip label={`${rows.length} étude(s)`} />
        {rows.some((r) => r.late !== undefined) && (
          <Chip
            label={`${rows.filter((r) => r.late).length} en retard`}
            color={rows.some((r) => r.late) ? 'error' : 'default'}
            variant="outlined"
          />
        )}
        <Chip
          label={`${rows.filter((r) => r.replanning).length} à replanifier`}
          variant="outlined"
        />
        <Chip
          label={`${rows.filter((r) => r.planned_hours === null).length} sans estimation`}
          variant="outlined"
        />
      </Stack>
      <Paper variant="outlined">
        <TableContainer sx={{ maxHeight: 620 }}>
          <Table stickyHeader size="small" aria-label={name}>
            <TableHead>
              <TableRow>
                {[
                  'Étude / parc',
                  'Priorité / statut',
                  'Échéance',
                  'Charge (h)',
                  ...(showOwner ? ['Responsable / site / section'] : []),
                  'Alertes',
                  ...(onPoint ? ['Action'] : []),
                ].map((h) => (
                  <TableCell key={h}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.slice(current * size, (current + 1) * size).map((r) => (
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
                    <Typography variant="body2">{r.status}</Typography>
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
                  {showOwner && (
                    <TableCell>
                      <Typography variant="body2">
                        {r.responsible ?? '—'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {[r.site, r.section].filter(Boolean).join(' · ')}
                      </Typography>
                    </TableCell>
                  )}
                  <TableCell>
                    <Stack gap={0.5} alignItems="start">
                      {r.late && (
                        <Chip label="En retard" color="error" size="small" />
                      )}
                      {r.replanning && (
                        <Chip
                          label="À replanifier"
                          color="warning"
                          size="small"
                        />
                      )}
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
              {!rows.length && (
                <TableRow>
                  <TableCell colSpan={7}>
                    Aucune étude ne correspond aux filtres.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={rows.length}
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
