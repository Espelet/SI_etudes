import { StudyOverview } from '../StudyOverview';
import { StudyPlanning } from '../StudyWorkflow';
import { StudyList } from '../StudyList';
import { ActiveFilters } from '../ActiveFilters';
import { useState } from 'react';
import {
  Alert,
  Button,
  Drawer,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { allReferences, useApi } from '../api';
import { type Study } from './types';

export function StudyPortfolio({
  studies,
  onPoint,
}: {
  studies: Study[];
  onPoint: (id: string) => void;
}) {
  const api = useApi();
  const [search, setSearch] = useState(''),
    [park, setPark] = useState(''),
    [status, setStatus] = useState(''),
    [sort, setSort] = useState('date');
  const [priority, setPriority] = useState(''),
    [alert, setAlert] = useState(''),
    [descending, setDescending] = useState(false);
  const [selected, setSelected] = useState<Study | null>(null);
  const detail = useQuery({
    queryKey: ['study-detail', selected?.id],
    queryFn: () => api<Record<string, unknown>>(`/studies/${selected?.id}`),
    enabled: Boolean(selected),
  });
  const skills = useQuery({
    queryKey: ['project-skills'],
    queryFn: () => allReferences(api, 'skills'),
    enabled: Boolean(selected),
  });
  const rows = studies
    .filter(
      (s) =>
        `${s.reference} ${s.title}`
          .toLocaleLowerCase('fr')
          .includes(search.toLocaleLowerCase('fr')) &&
        (!park || s.vehicle_park === park) &&
        (!status || s.status === status) &&
        (!priority || s.priority === priority) &&
        (!alert ||
          (alert === 'replanning'
            ? s.requires_replanning
            : s.planned_hours === null)),
    )
    .sort((a, b) => {
      const left =
        sort === 'remaining'
          ? a.remaining_hours
          : sort === 'reference'
            ? a.reference
            : a.planned_end_date;
      const right =
        sort === 'remaining'
          ? b.remaining_hours
          : sort === 'reference'
            ? b.reference
            : b.planned_end_date;
      if (left === null)
        return right === null ? a.reference.localeCompare(b.reference) : 1;
      if (right === null) return -1;
      const comparison =
        sort === 'remaining'
          ? Number(left) - Number(right)
          : left.localeCompare(right, 'fr');
      return (
        (descending ? -comparison : comparison) ||
        a.reference.localeCompare(b.reference)
      );
    });
  return (
    <Stack gap={2}>
      <Typography variant="h6">Mon portefeuille d’études</Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} gap={2} flexWrap="wrap">
        <TextField
          label="Rechercher une étude"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <TextField
          select
          label="Parc"
          value={park}
          sx={{ minWidth: 160 }}
          onChange={(e) => setPark(e.target.value)}
        >
          <MenuItem value="">Tous les parcs</MenuItem>
          {[...new Set(studies.map((s) => s.vehicle_park))].map((p) => (
            <MenuItem key={p} value={p}>
              {p}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Statut"
          value={status}
          sx={{ minWidth: 160 }}
          onChange={(e) => setStatus(e.target.value)}
        >
          <MenuItem value="">Tous les statuts</MenuItem>
          {[...new Set(studies.map((s) => s.status))].map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Trier par"
          value={sort}
          sx={{ minWidth: 180 }}
          onChange={(e) => setSort(e.target.value)}
        >
          <MenuItem value="date">Fin planifiée</MenuItem>
          <MenuItem value="remaining">Reste à charge</MenuItem>
          <MenuItem value="reference">Référence</MenuItem>
        </TextField>
        <TextField
          select
          label="Priorité"
          value={priority}
          sx={{ minWidth: 130 }}
          onChange={(e) => setPriority(e.target.value)}
        >
          <MenuItem value="">Toutes</MenuItem>
          {[...new Set(studies.map((s) => s.priority))].map((p) => (
            <MenuItem key={p} value={p}>
              {p}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Alertes"
          value={alert}
          sx={{ minWidth: 150 }}
          onChange={(e) => setAlert(e.target.value)}
        >
          <MenuItem value="">Toutes</MenuItem>
          <MenuItem value="replanning">À replanifier</MenuItem>
          <MenuItem value="unestimated">Sans estimation</MenuItem>
        </TextField>
        <TextField
          select
          label="Ordre"
          value={descending ? 'true' : 'false'}
          sx={{ minWidth: 130 }}
          onChange={(e) => setDescending(e.target.value === 'true')}
        >
          <MenuItem value="false">Croissant</MenuItem>
          <MenuItem value="true">Décroissant</MenuItem>
        </TextField>
      </Stack>
      <ActiveFilters
        values={{
          ...(search && { search }),
          ...(park && { park }),
          ...(status && { status }),
          ...(priority && { priority }),
          ...(alert && { alert }),
          ...(sort !== 'date' && { sort }),
          ...(descending && { descending: 'true' }),
        }}
        label={(key, value) =>
          `${({ search: 'Recherche', park: 'Parc', status: 'Statut', priority: 'Priorité', alert: 'Alerte' } as Record<string, string>)[key]} : ${value === 'replanning' ? 'À replanifier' : value === 'unestimated' ? 'Sans estimation' : value}`
        }
        remove={(key) => {
          (
            ({
              search: setSearch,
              park: setPark,
              status: setStatus,
              priority: setPriority,
              alert: setAlert,
            }) as Record<string, (s: string) => void>
          )[key]?.('');
        }}
        reset={() => {
          setSearch('');
          setPark('');
          setStatus('');
          setPriority('');
          setAlert('');
          setSort('date');
          setDescending(false);
        }}
      />
      {studies.length === 0 && (
        <Alert severity="info">
          Aucune étude affectée à votre identité. Le changement de rôle conserve
          votre identité et vos affectations.
        </Alert>
      )}
      <StudyList
        key={JSON.stringify([
          search,
          park,
          status,
          priority,
          alert,
          sort,
          descending,
        ])}
        name="Mes études"
        rows={rows.map((s) => ({
          ...s,
          park: s.vehicle_park,
          replanning: s.requires_replanning,
        }))}
        onSelect={(id) => setSelected(studies.find((s) => s.id === id) ?? null)}
        onPoint={onPoint}
      />
      <Drawer
        anchor="right"
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        <Stack
          gap={2}
          sx={{
            p: 3,
            width: { xs: '90vw', sm: 780 },
            maxWidth: '100vw',
            boxSizing: 'border-box',
          }}
          role="region"
          aria-label="Fiche étude"
        >
          <Button onClick={() => setSelected(null)}>Fermer la fiche</Button>
          <Typography variant="h6">
            {selected?.reference} — {selected?.title}
          </Typography>
          {detail.isPending && <Typography>Chargement de la fiche…</Typography>}
          {detail.error && (
            <Alert severity="error">{detail.error.message}</Alert>
          )}
          {detail.data && (
            <>
              <StudyOverview
                study={{ ...selected, ...detail.data }}
                labels={{ park: selected?.vehicle_park }}
                skills={skills.data ?? []}
              />
              {skills.error && (
                <Alert severity="error">{skills.error.message}</Alert>
              )}
              {selected && (
                <StudyPlanning
                  key={selected.id}
                  id={selected.id}
                  hours={detail.data.planned_hours as string | null}
                  end={detail.data.planned_end_date as string | null}
                  start={String(detail.data.start_date ?? '')}
                />
              )}
              <Button
                variant="contained"
                onClick={() => {
                  if (selected) onPoint(selected.id);
                  setSelected(null);
                }}
              >
                Pointer cette étude
              </Button>
            </>
          )}
        </Stack>
      </Drawer>
    </Stack>
  );
}
