/**
 * Edit Monday–Friday activity cells and save the complete week with concurrency checks.
 */
import { Fragment, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../api';
import type { Reference } from '../types';
import {
  cellKey,
  cents,
  displayDate,
  hours,
  localDate,
  shift,
  targetOf,
  type Study,
  type Week,
} from './types';

const sticky = {
  position: 'sticky',
  left: 0,
  bgcolor: 'background.paper',
  zIndex: 1,
  minWidth: 240,
} as const;
export function WeeklyGrid({
  initial,
  studies,
  categories,
  extra,
  onDirty,
  onBusy,
}: {
  initial: Week;
  studies: Study[];
  categories: Reference[];
  extra: string[];
  onDirty: (dirty: boolean) => void;
  onBusy: (busy: boolean) => void;
}) {
  const api = useApi(),
    cache = useQueryClient();
  const [baseline, setBaseline] = useState(initial);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const days = Array.from({ length: 5 }, (_, i) => shift(baseline.week, i));
  const totals: Record<string, number> = {};
  for (const entry of baseline.entries) {
    const key = cellKey(targetOf(entry), entry.entry_date);
    totals[key] = (totals[key] ?? 0) + Math.round(Number(entry.hours) * 100);
  }
  const targets = [
    ...new Set([
      ...baseline.entries
        .filter((e) => days.includes(e.entry_date))
        .map(targetOf),
      ...added,
      ...extra,
    ]),
  ];
  const label = (target: string) => {
    const study = studies.find((s) => target === `study:${s.id}`);
    return study
      ? `${study.reference} — ${study.title}`
      : (categories.find((c) => target === `category:${c.id}`)?.label ??
          baseline.entries.find((e) => targetOf(e) === target)?.label ??
          'Étude antérieure');
  };
  const canEdit = (target: string) =>
    target.startsWith('study:')
      ? studies.some((s) => target === `study:${s.id}`)
      : categories.some((c) => target === `category:${c.id}` && c.is_active);
  const value = (target: string, day: string) =>
    cents(
      draft[cellKey(target, day)] ??
        String((totals[cellKey(target, day)] ?? 0) / 100),
    );
  const daily = days.map((day) =>
    targets.reduce((sum, target) => sum + (value(target, day) ?? 0), 0),
  );
  const limit = Math.round(Number(baseline.daily_hours) * 100);
  const invalid =
    Object.values(draft).some((v) => cents(v) === null) ||
    daily.some((v) => v > limit);
  const dirty = Object.keys(draft).length > 0;
  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);
  const save = useMutation({
    mutationFn: () =>
      api<Week>(`/time-week?week=${baseline.week}`, {
        method: 'PUT',
        body: JSON.stringify({
          revision: baseline.revision,
          cells: Object.entries(draft).map(([key, v]) => {
            const [target, entry_date] = key.split('/');
            const [kind, id] = target.split(':');
            return {
              entry_date,
              hours: ((cents(v) ?? 0) / 100).toFixed(2),
              study_id: kind === 'study' ? id : null,
              category_id: kind === 'category' ? id : null,
            };
          }),
        }),
      }),
    onSuccess: async (data) => {
      setBaseline(data);
      setDraft({});
      setSuccess(true);
      cache.setQueryData(['time-week', data.week], data);
      await Promise.all(
        ['dashboard', 'time-entries', 'time-totals', 'weekly-reviews'].map(
          (key) => cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  useEffect(() => {
    onBusy(save.isPending);
  }, [save.isPending, onBusy]);
  // Refresh clean grids after a correction in the history tab; keep the original
  // revision while a draft exists so concurrent edits are rejected by the server.
  useEffect(() => {
    if (!dirty && !save.isPending) setBaseline(initial);
  }, [initial, dirty, save.isPending]);
  return (
    <Stack gap={2}>
      <Alert
        severity={baseline.review_status === 'changed' ? 'warning' : 'info'}
      >
        Contrôle hebdomadaire :{' '}
        {
          {
            pending: 'À contrôler',
            reviewed: 'Contrôlée',
            changed: 'À recontrôler',
          }[baseline.review_status]
        }
        .
        {baseline.review_comment && ` Observation : ${baseline.review_comment}`}
      </Alert>
      <Typography variant="body2">
        Plafond journalier : {baseline.daily_hours.replace('.', ',')} h. Saisie
        en heures décimales (7,6 h = 7 h 36). Une cellule vide ou à zéro retire
        le pointage correspondant à l’enregistrement.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
        {(['study', 'category'] as const).map((kind) => (
          <TextField
            key={kind}
            select
            label={
              kind === 'study' ? 'Ajouter une étude' : 'Ajouter une activité'
            }
            value=""
            sx={{ minWidth: 250 }}
            disabled={save.isPending}
            onChange={(e) => {
              setAdded([...added, e.target.value]);
              setSuccess(false);
            }}
          >
            {(kind === 'study'
              ? studies.map((s) => ({
                  value: `study:${s.id}`,
                  label: `${s.reference} — ${s.title}`,
                }))
              : categories
                  .filter((c) => c.is_active)
                  .map((c) => ({ value: `category:${c.id}`, label: c.label }))
            )
              .filter((o) => !targets.includes(o.value))
              .map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
          </TextField>
        ))}
      </Stack>
      <TableContainer
        component={Paper}
        variant="outlined"
        sx={{ maxHeight: 560 }}
      >
        <Table
          stickyHeader
          size="small"
          aria-label="Pointage hebdomadaire"
          sx={{ minWidth: 900 }}
        >
          <caption>Pointage hebdomadaire</caption>
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...sticky, zIndex: 3 }}>
                Étude / activité
              </TableCell>
              {days.map((day, i) => (
                <TableCell key={day} align="center">
                  {['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.'][i]}{' '}
                  {displayDate(day).slice(0, 5)}
                </TableCell>
              ))}
              <TableCell align="right">Total semaine</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {['study:', 'category:'].map((prefix) => (
              <Fragment key={prefix}>{renderGroup(prefix)}</Fragment>
            ))}
            {targets.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  Ajoutez une étude ou une activité pour commencer la semaine.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter>
            <TableRow
              sx={{
                '& th, & td': {
                  position: 'sticky',
                  bottom: 0,
                  bgcolor: 'background.paper',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  zIndex: 2,
                },
              }}
            >
              <TableCell
                component="th"
                scope="row"
                sx={{ ...sticky, zIndex: '3 !important' }}
              >
                Total journalier
              </TableCell>
              {daily.map((n, i) => (
                <TableCell
                  key={days[i]}
                  align="center"
                  sx={{ color: n > limit ? 'error.main' : 'text.primary' }}
                >
                  {hours(n)} h
                </TableCell>
              ))}
              <TableCell align="right">
                {hours(daily.reduce((a, b) => a + b, 0))} h
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
      {baseline.entries.some((e) => !days.includes(e.entry_date)) && (
        <Alert severity="info">
          Des pointages de week-end sont conservés. Consultez-les et
          corrigez-les dans « Mon activité » ; ils ne figurent pas dans le total
          lundi–vendredi.
        </Alert>
      )}
      {invalid && (
        <Alert severity="error">
          Vérifiez les heures (0 à 24, deux décimales maximum) et le plafond
          quotidien. Les totaux ignorent les cellules invalides.
        </Alert>
      )}
      {save.error && (
        <Alert severity="error">
          {save.error.message} Vos modifications restent affichées.
        </Alert>
      )}
      {success && !dirty && (
        <Alert severity="success">La semaine a été enregistrée.</Alert>
      )}
      <Stack direction="row" gap={2} alignItems="center" flexWrap="wrap">
        <Button
          variant="contained"
          disabled={!dirty || invalid || save.isPending}
          onClick={() => save.mutate()}
        >
          Enregistrer les modifications
        </Button>
        <Button
          disabled={!dirty || save.isPending}
          onClick={() => {
            if (
              window.confirm('Abandonner les modifications non enregistrées ?')
            ) {
              setDraft({});
              save.reset();
            }
          }}
        >
          Annuler les modifications
        </Button>
        <Typography role="status">
          {save.isPending
            ? 'Enregistrement…'
            : dirty
              ? 'Modifications non enregistrées'
              : 'Aucune modification en attente'}
        </Typography>
      </Stack>
    </Stack>
  );

  function renderGroup(prefix: string) {
    const rows = targets.filter((target) => target.startsWith(prefix));
    if (!rows.length) return null;
    return (
      <>
        {/* Keep groups visually distinct without nested tables. */}
        <TableRow>
          <TableCell
            colSpan={7}
            sx={{ bgcolor: 'action.hover', fontWeight: 'bold' }}
          >
            {prefix === 'study:' ? 'Études' : 'Activités hors étude'}
          </TableCell>
        </TableRow>
        {rows.map((target) => (
          <TableRow key={target}>
            <TableCell component="th" scope="row" sx={sticky}>
              {label(target)}
              {!canEdit(target) && (
                <Typography variant="caption" display="block">
                  Historique en lecture seule
                </Typography>
              )}
            </TableCell>
            {days.map((day) => {
              const key = cellKey(target, day);
              return (
                <TableCell key={day}>
                  <TextField
                    size="small"
                    value={
                      draft[key] ??
                      (totals[key]
                        ? String(totals[key] / 100).replace('.', ',')
                        : '')
                    }
                    disabled={
                      save.isPending || day > localDate() || !canEdit(target)
                    }
                    error={key in draft && cents(draft[key]) === null}
                    slotProps={{
                      htmlInput: {
                        'aria-label': `${label(target)} — ${displayDate(day)}`,
                        inputMode: 'decimal',
                      },
                    }}
                    sx={{ minWidth: 85 }}
                    onChange={(e) => {
                      const next = { ...draft, [key]: e.target.value };
                      if (cents(e.target.value) === (totals[key] ?? 0))
                        delete next[key];
                      setDraft(next);
                      setSuccess(false);
                    }}
                  />
                </TableCell>
              );
            })}
            <TableCell align="right">
              {hours(
                days.reduce((sum, day) => sum + (value(target, day) ?? 0), 0),
              )}{' '}
              h
            </TableCell>
          </TableRow>
        ))}
      </>
    );
  }
}
