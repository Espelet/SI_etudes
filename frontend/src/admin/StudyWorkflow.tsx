/** Present lifecycle controls and delegate all transition validation to the server. */
import { CentralStudyValidation } from './CentralStudyValidation';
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

function useSaveStudy(
  id: string,
  step: 'assignment' | 'planning' | 'lifecycle',
) {
  const api = useApi(),
    cache = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, string | null>) =>
      api(`/studies/${id}/${step}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      await Promise.all(
        [
          'study-detail',
          'study-workflow',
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

export function StudyLifecycle({
  id,
  central,
  status,
  reason: initialReason = '',
}: {
  id: string;
  central: boolean;
  status: string;
  reason?: string;
}) {
  const [reason, setReason] = useState(initialReason);
  const [pending, setPending] = useState<string | null>(null);
  const save = useSaveStudy(id, 'lifecycle');
  if (central)
    return status === 'Ouvert' ? <CentralStudyValidation id={id} /> : null;
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={2}>
        <Typography variant="h6">Cycle de vie — {status}</Typography>
        {central
          ? status === 'Ouvert' && (
              <Button onClick={() => setPending('validate')}>
                Valider l’étude
              </Button>
            )
          : status !== 'Terminée' && (
              <>
                <TextField
                  multiline
                  minRows={2}
                  label="Motif du blocage"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  slotProps={{ htmlInput: { maxLength: 4000 } }}
                />
                <Button
                  disabled={!reason.trim()}
                  onClick={() => setPending('block')}
                >
                  {status === 'Bloquée'
                    ? 'Modifier le motif du blocage'
                    : 'Bloquer l’étude'}
                </Button>
                {status === 'Bloquée' && (
                  <Button onClick={() => setPending('unblock')}>
                    Lever le blocage
                  </Button>
                )}
                <Button onClick={() => setPending('complete')}>
                  Terminer l’étude
                </Button>
              </>
            )}
        {pending && (
          <Alert severity="warning">
            Confirmer cette action sur l’étude ?
            <Button
              disabled={save.isPending}
              onClick={() => {
                save.mutate({ action: pending, reason });
                setPending(null);
              }}
            >
              Confirmer
            </Button>
            <Button onClick={() => setPending(null)}>Annuler</Button>
          </Alert>
        )}
        {save.error && <Alert severity="error">{save.error.message}</Alert>}
        {save.isSuccess && (
          <Alert severity="success">Cycle de vie mis à jour.</Alert>
        )}
      </Stack>
    </Paper>
  );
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
  const [comment, setComment] = useState('');
  const [clientComment, setClientComment] = useState('');
  const save = useSaveStudy(id, 'planning');
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack
        component="form"
        gap={2}
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({
            planned_hours: planned,
            planned_end_date: date,
            comment,
            client_comment: clientComment,
          });
        }}
      >
        <Typography variant="h6">Proposition de planification</Typography>
        <TextField
          multiline
          minRows={2}
          label="Commentaire explicatif de replanification"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required={hours !== null}
        />
        <TextField
          multiline
          minRows={2}
          label="Commentaire destiné au Client (facultatif)"
          value={clientComment}
          onChange={(e) => setClientComment(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 4000 } }}
          helperText="Pour une étude rattachée à un organisme Client, ce texte et l’échéance seront transmis après validation finale du pilote local. Le commentaire interne ci-dessus reste confidentiel."
        />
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
          <Alert severity="success">
            Proposition transmise au chef de section.
          </Alert>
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
          save.mutate({
            section_id: sectionId,
            responsible_id: person || null,
          });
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
          select
          label="Responsable de projet"
          value={person}
          onChange={(e) => setPerson(e.target.value)}
        >
          <MenuItem value="">À affecter</MenuItem>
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
          disabled={save.isPending || !sectionId}
        >
          Enregistrer l’affectation
        </Button>
      </Stack>
    </Paper>
  );
}
