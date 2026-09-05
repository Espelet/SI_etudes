import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
} from '@mui/material';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useApi, allReferences } from './api';
import type { Page } from './types';

interface Study {
  vehicle_park: string;
  priority: string;
  progress_percent: string | null;
  id: string;
  reference: string;
  title: string;
  planned_hours: string | null;
  consumed_hours: string;
  remaining_hours: string | null;
  status: string;
  requested_end_date: string;
  planned_end_date: string | null;
  requires_replanning: boolean;
}
interface Entry {
  id: string;
  entry_date: string;
  hours: string;
  study_id: string | null;
  category_id: string | null;
}

export function ProjectWorkspace() {
  const api = useApi();
  const cache = useQueryClient();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [day, setDay] = useState(new Date().toLocaleDateString('en-CA'));
  const [hours, setHours] = useState('');
  const [target, setTarget] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useQuery({
    queryKey: ['study-detail', selected],
    queryFn: () => api<Record<string, unknown>>(`/studies/${selected}`),
    enabled: Boolean(selected),
  });
  const totals = useQuery({
    queryKey: ['time-totals'],
    queryFn: () => api<Record<string, string>>('/time-summary'),
  });
  const studies = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<Study[]>('/dashboard'),
  });
  const categories = useQuery({
    queryKey: ['activity-options'],
    queryFn: () => allReferences(api, 'activity-categories'),
  });
  const history = useQuery({
    queryKey: ['time-entries', page],
    queryFn: () =>
      api<Page<Entry>>(`/time-entries?offset=${page * 50}&limit=50`),
  });
  const save = useMutation({
    mutationFn: () =>
      api<Entry>(`/time-entries${editing ? `/${editing}` : ''}`, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          entry_date: day,
          hours,
          study_id: target.startsWith('study:') ? target.slice(6) : null,
          category_id: target.startsWith('category:') ? target.slice(9) : null,
        }),
      }),
    onSuccess: async () => {
      setEditing(null);
      setHours('');
      await cache.invalidateQueries({ queryKey: ['dashboard'] });
      await cache.invalidateQueries({ queryKey: ['time-entries'] });
      await cache.invalidateQueries({ queryKey: ['time-totals'] });
    },
  });
  return (
    <Stack gap={3}>
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        fullWidth
      >
        <DialogTitle>Fiche étude</DialogTitle>
        <DialogContent>
          {detail.isError && (
            <Alert severity="error">{detail.error.message}</Alert>
          )}
          {Object.entries({
            reference: 'Référence',
            title: 'Intitulé',
            description: 'Besoin client',
            client: 'Client',
            beneficiary: 'Bénéficiaire',
            technical_contact: 'Correspondant technique',
            prescriber: 'Prescripteur',
            budget_code: 'Budget',
            is_rac: 'RAC',
            is_innovation: 'Innovation',
            start_date: 'Date de début',
          }).map(([key, label]) => (
            <Typography key={key}>
              {label} : {String(detail.data?.[key] ?? '—')}
            </Typography>
          ))}
        </DialogContent>
      </Dialog>
      <Typography variant="h5">
        Répartition de mon activité — tout l’historique
      </Typography>
      {totals.isError && <Alert severity="error">{totals.error.message}</Alert>}
      {Object.entries(totals.data ?? {}).map(([label, value]) => (
        <Typography key={label}>
          {label} : {value} h
        </Typography>
      ))}
      <Typography variant="h5">Mon portefeuille d’études</Typography>
      {studies.isError && (
        <Alert severity="error">{studies.error.message}</Alert>
      )}
      {studies.data?.length === 0 && (
        <Alert severity="info">
          Aucune étude affectée à votre identité. Le changement de rôle conserve
          votre identité et vos affectations.
        </Alert>
      )}
      {studies.data?.map((study) => (
        <Paper variant="outlined" sx={{ p: 2 }} key={study.id}>
          <Typography>
            Parc : {study.vehicle_park} · Priorité : {study.priority} · Charge
            consommée : {study.progress_percent ?? 'Non estimée'} %
          </Typography>
          <Typography variant="h6">
            {study.reference} — {study.title}
          </Typography>
          <Typography>
            Statut : {study.status} · Prévu :{' '}
            {study.planned_hours ?? 'Non estimé'} h · Consommé :{' '}
            {study.consumed_hours} h · Reste :{' '}
            {study.remaining_hours ?? 'Non estimé'} h
          </Typography>
          <Typography>
            Fin souhaitée : {study.requested_end_date} · Fin planifiée :{' '}
            {study.planned_end_date ?? 'Non planifiée'}
          </Typography>
          {study.requires_replanning && (
            <Alert severity="warning">Étude à replanifier</Alert>
          )}
          <Button onClick={() => setSelected(study.id)}>
            Consulter la fiche
          </Button>
        </Paper>
      ))}
      <Typography variant="h5">
        {editing ? 'Modifier le pointage' : 'Pointer mon activité'}
      </Typography>
      <Stack
        component="form"
        gap={2}
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField
          label="Date"
          type="date"
          value={day}
          onChange={(event) => setDay(event.target.value)}
          required
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          select
          label="Étude ou activité"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          required
        >
          {studies.data?.map((study) => (
            <MenuItem key={study.id} value={`study:${study.id}`}>
              {study.reference} — {study.title}
            </MenuItem>
          ))}
          {categories.data
            ?.filter((category) => category.is_active)
            .map((category) => (
              <MenuItem key={category.id} value={`category:${category.id}`}>
                {category.label}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          label="Heures"
          type="number"
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          required
          slotProps={{ htmlInput: { min: 0.01, max: 24, step: 0.01 } }}
        />
        {save.isError && <Alert severity="error">{save.error.message}</Alert>}
        {categories.isError && (
          <Alert severity="error">{categories.error.message}</Alert>
        )}
        <Button
          type="submit"
          variant="contained"
          disabled={save.isPending || !target}
        >
          Enregistrer le pointage
        </Button>
        {editing && (
          <Button
            onClick={() => {
              setEditing(null);
              setHours('');
            }}
          >
            Annuler
          </Button>
        )}
      </Stack>
      <Typography variant="h5">Historique de mes pointages</Typography>
      {history.isError && (
        <Alert severity="error">{history.error.message}</Alert>
      )}
      {history.data?.items.map((entry) => (
        <Paper key={entry.id} variant="outlined" sx={{ p: 2 }}>
          <Typography>
            {entry.entry_date} · {entry.hours} h ·{' '}
            {studies.data?.find((study) => study.id === entry.study_id)
              ?.title ??
              categories.data?.find(
                (category) => category.id === entry.category_id,
              )?.label ??
              'Étude antérieure'}
          </Typography>
          <Button
            onClick={() => {
              setEditing(entry.id);
              setDay(entry.entry_date);
              setHours(entry.hours);
              setTarget(
                entry.study_id
                  ? `study:${entry.study_id}`
                  : `category:${entry.category_id}`,
              );
            }}
          >
            Modifier
          </Button>
        </Paper>
      ))}
      <Stack direction="row">
        <Button disabled={page === 0} onClick={() => setPage(page - 1)}>
          Précédent
        </Button>
        <Button
          disabled={(page + 1) * 50 >= (history.data?.total ?? 0)}
          onClick={() => setPage(page + 1)}
        >
          Suivant
        </Button>
      </Stack>
    </Stack>
  );
}
