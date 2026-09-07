import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
import { useStudyOptions } from './studyFormData';

function useSaveStudy(id: string, step: 'assignment' | 'planning') {
  const api = useApi(),
    cache = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, string>) =>
      api(`/studies/${id}/${step}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await Promise.all(
        [
          'study-detail',
          'planning-report',
          'dashboard',
          'studies',
          'assignment',
          'audit',
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
}

export function StudyPlanning({
  id,
  hours,
  end,
  start,
}: {
  id: string;
  hours: string | null;
  end: string | null;
  start: string;
}) {
  const [planned, setPlanned] = useState(hours ?? ''),
    [date, setDate] = useState(end ?? '');
  const save = useSaveStudy(id, 'planning');
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack
        component="form"
        gap={2}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ planned_hours: planned, planned_end_date: date });
        }}
      >
        <Typography variant="h6">Ma planification</Typography>
        <Typography variant="body2">
          En tant que responsable affecté, renseignez votre estimation et
          l’échéance réalisable.
        </Typography>
        <TextField
          required
          type="number"
          label="Charge estimée (h)"
          value={planned}
          onChange={(e) => setPlanned(e.target.value)}
          slotProps={{ htmlInput: { min: 0, max: 99999999.99, step: 0.01 } }}
        />
        <TextField
          required
          type="date"
          label="Date de fin planifiée"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: start },
          }}
        />
        {save.error && <Alert severity="error">{save.error.message}</Alert>}
        {save.isSuccess && (
          <Alert severity="success">Planification enregistrée.</Alert>
        )}
        <Button type="submit" variant="contained" disabled={save.isPending}>
          Enregistrer ma planification
        </Button>
      </Stack>
    </Paper>
  );
}

export function StudyAssignment({
  id,
  site,
  section,
  responsible,
  required,
}: {
  id: string;
  site: string;
  section: string | null;
  responsible?: string | null;
  required: string[];
}) {
  const options = useStudyOptions();
  const [sectionId, setSection] = useState(section ?? ''),
    [person, setPerson] = useState(responsible ?? '');
  const save = useSaveStudy(id, 'assignment');
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack
        component="form"
        gap={2}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ section_id: sectionId, responsible_id: person });
        }}
      >
        <Typography variant="h6">Affectation locale</Typography>
        <TextField
          required
          select
          label="Section attribuée"
          value={sectionId}
          onChange={(e) => {
            setSection(e.target.value);
            setPerson('');
          }}
        >
          {(options.data?.sections ?? [])
            .filter((s) => s.site_id === site)
            .map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.label}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          required
          select
          label="Responsable de projet"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          {(options.data?.people ?? [])
            .filter(
              (p) =>
                p.site_id === site &&
                p.section_id === sectionId &&
                required.every((id) =>
                  p.specialities.some((s) => s.skill_id === id),
                ),
            )
            .map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
        </TextField>
        <Typography variant="caption">
          Seuls les responsables de la section possédant les spécialités
          requises sont proposés.
        </Typography>
        {options.error && (
          <Alert severity="error">{options.error.message}</Alert>
        )}
        {save.error && <Alert severity="error">{save.error.message}</Alert>}
        {save.isSuccess && (
          <Alert severity="success">Affectation enregistrée.</Alert>
        )}
        <Button
          type="submit"
          variant="contained"
          disabled={save.isPending || !person || !sectionId}
        >
          Enregistrer l’affectation
        </Button>
      </Stack>
    </Paper>
  );
}
