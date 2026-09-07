import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../api';
import type { Page, Reference } from '../types';
import {
  displayDate,
  localDate,
  shift,
  targetOf,
  type Entry,
  type Study,
} from './types';

export function ActivityHistory({
  studies,
  categories,
}: {
  studies: Study[];
  categories: Reference[];
}) {
  const api = useApi(),
    cache = useQueryClient();
  const [month, setMonth] = useState(localDate().slice(0, 7)),
    [all, setAll] = useState(false),
    [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [day, setDay] = useState(''),
    [hours, setHours] = useState(''),
    [target, setTarget] = useState('');
  const first = `${month}-01`;
  const last = month ? shift(`${shift(first, 32).slice(0, 7)}-01`, -1) : '';
  const params = all ? '' : `&start_date=${first}&end_date=${last}`;
  const history = useQuery({
    queryKey: ['time-entries', page, params],
    queryFn: () =>
      api<Page<Entry>>(`/time-entries?offset=${page * 50}&limit=50${params}`),
    enabled: all || Boolean(month),
  });
  const totals = useQuery({
    queryKey: ['time-totals', params],
    queryFn: () =>
      api<Record<string, string>>(`/time-summary?${params.slice(1)}`),
    enabled: all || Boolean(month),
  });
  const save = useMutation({
    mutationFn: () =>
      api(`/time-entries/${editing?.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          entry_date: day,
          hours: hours.replace(',', '.'),
          study_id: target.startsWith('study:') ? target.slice(6) : null,
          category_id: target.startsWith('category:') ? target.slice(9) : null,
        }),
      }),
    onSuccess: async () => {
      setEditing(null);
      await Promise.all(
        [
          'time-entries',
          'time-totals',
          'dashboard',
          'time-week',
          'weekly-reviews',
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
  const label = (e: Entry) =>
    studies.find((s) => s.id === e.study_id)?.title ??
    categories.find((c) => c.id === e.category_id)?.label ??
    `Étude antérieure (${e.study_id})`;
  return (
    <Stack gap={2}>
      <Typography variant="h6">Répartition de mon activité</Typography>
      <Stack direction="row" gap={2} flexWrap="wrap">
        <TextField
          type="month"
          label="Mois consulté"
          value={month}
          disabled={all}
          onChange={(e) => {
            setMonth(e.target.value);
            setPage(0);
          }}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <Button
          onClick={() => {
            setAll(!all);
            setPage(0);
          }}
        >
          {all ? 'Revenir à la vue mensuelle' : 'Tout l’historique'}
        </Button>
      </Stack>
      <Typography>
        {all
          ? 'Tout l’historique'
          : `Du ${month ? displayDate(first) : '—'} au ${month ? displayDate(last) : '—'}`}
      </Typography>
      {totals.error && <Alert severity="error">{totals.error.message}</Alert>}
      <Stack direction="row" gap={2} flexWrap="wrap">
        {Object.entries(totals.data ?? {}).map(([label, value]) => (
          <Paper key={label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2">{label}</Typography>
            <Typography variant="h6">{value.replace('.', ',')} h</Typography>
          </Paper>
        ))}
      </Stack>
      <Typography variant="h6">Historique de mes pointages</Typography>
      {history.error && <Alert severity="error">{history.error.message}</Alert>}
      {history.isFetching && (
        <Typography role="status">Chargement des pointages…</Typography>
      )}
      <TableContainer>
        <Table size="small" aria-label="Historique des pointages">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Étude / activité</TableCell>
              <TableCell align="right">Heures</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {history.data?.items.map((e) => (
              <TableRow key={e.id}>
                <TableCell>{displayDate(e.entry_date)}</TableCell>
                <TableCell>{label(e)}</TableCell>
                <TableCell align="right">{e.hours.replace('.', ',')}</TableCell>
                <TableCell>
                  <Button
                    onClick={() => {
                      setEditing(e);
                      setDay(e.entry_date);
                      setHours(e.hours);
                      setTarget(targetOf(e));
                      save.reset();
                    }}
                  >
                    Modifier
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {history.data?.total === 0 && (
              <TableRow>
                <TableCell colSpan={4}>
                  Aucun pointage sur cette période.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack direction="row" alignItems="center" gap={2}>
        <Button disabled={page === 0} onClick={() => setPage(page - 1)}>
          Précédent
        </Button>
        <Typography>
          {history.data?.total ?? 0} saisies · Page {page + 1}
        </Typography>
        <Button
          disabled={(page + 1) * 50 >= (history.data?.total ?? 0)}
          onClick={() => setPage(page + 1)}
        >
          Suivant
        </Button>
      </Stack>
      <Dialog
        open={Boolean(editing)}
        onClose={() => {
          if (!save.isPending) setEditing(null);
        }}
        fullWidth
      >
        <DialogTitle>Modifier le pointage</DialogTitle>
        <DialogContent>
          <Stack
            component="form"
            gap={2}
            sx={{ pt: 1 }}
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <TextField
              label="Date du pointage"
              type="date"
              value={day}
              required
              disabled={save.isPending}
              onChange={(e) => setDay(e.target.value)}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { max: localDate() },
              }}
            />
            <TextField
              label="Étude ou activité"
              select
              value={target}
              required
              disabled={save.isPending}
              onChange={(e) => setTarget(e.target.value)}
            >
              {studies.map((s) => (
                <MenuItem key={s.id} value={`study:${s.id}`}>
                  {s.reference} — {s.title}
                </MenuItem>
              ))}
              {categories
                .filter((c) => c.is_active)
                .map((c) => (
                  <MenuItem key={c.id} value={`category:${c.id}`}>
                    {c.label}
                  </MenuItem>
                ))}
              {editing &&
                !studies.some((s) => `study:${s.id}` === target) &&
                !categories.some(
                  (c) => c.is_active && `category:${c.id}` === target,
                ) && (
                  <MenuItem value={target} disabled>
                    {label(editing)} — indisponible
                  </MenuItem>
                )}
            </TextField>
            <TextField
              label="Heures"
              value={hours}
              required
              disabled={save.isPending}
              onChange={(e) => setHours(e.target.value)}
              slotProps={{
                htmlInput: {
                  inputMode: 'decimal',
                  pattern: '[0-9]+([.,][0-9]{1,2})?',
                },
              }}
            />
            {save.error && <Alert severity="error">{save.error.message}</Alert>}
            <Button type="submit" variant="contained" disabled={save.isPending}>
              Enregistrer le pointage
            </Button>
            <Button disabled={save.isPending} onClick={() => setEditing(null)}>
              Annuler
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
