/** Collect site and study nature before confirming central study validation. */
import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
import { useStudyOptions, studyNatures } from './studyFormData';

export function CentralStudyValidation({
  id,
  onValidated,
}: {
  id: string;
  onValidated?: (nature: string) => void;
}) {
  const api = useApi(),
    cache = useQueryClient();
  const options = useStudyOptions();
  const detail = useQuery({
    queryKey: ['study-detail', id],
    queryFn: () =>
      api<{ site_id: string | null; nature: string | null }>(`/studies/${id}`),
  });
  const [editing, setEditing] = useState(false);
  const [site, setSite] = useState(''),
    [nature, setNature] = useState('');
  const save = useMutation({
    mutationFn: () =>
      api(`/studies/${id}/lifecycle`, {
        method: 'PUT',
        body: JSON.stringify({ action: 'validate', site_id: site, nature }),
      }),
    onSuccess: async () => {
      setEditing(false);
      onValidated?.(nature);
      await Promise.all(
        [
          'study-detail',
          'study-workflow',
          'planning-report',
          'dashboard',
          'studies',
          'client-intake',
          'client-studies',
          'client-detail',
          'audit',
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Tabs value={0} aria-label="Actions du pilote central">
        <Tab
          label="Validation de l’étude"
          id={`validation-${id}`}
          aria-controls={`validation-panel-${id}`}
        />
      </Tabs>
      <Stack
        role="tabpanel"
        id={`validation-panel-${id}`}
        aria-labelledby={`validation-${id}`}
        gap={2}
        sx={{ pt: 2 }}
      >
        <Typography>
          Confirmez le site de réalisation et la nature avant de transmettre
          l’étude pour planification.
        </Typography>
        {!editing && !save.isSuccess && (
          <Button
            variant="contained"
            disabled={!detail.data || !options.data}
            onClick={() => {
              setSite(detail.data?.site_id ?? '');
              setNature(detail.data?.nature ?? '');
              setEditing(true);
            }}
          >
            Valider l’étude
          </Button>
        )}
        {editing && (
          <Stack
            component="form"
            gap={2}
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <TextField
              required
              select
              label="Site destinataire"
              value={site}
              onChange={(e) => setSite(e.target.value)}
            >
              {options.data?.sites
                .filter((s) => s.is_active)
                .map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.label}
                  </MenuItem>
                ))}
            </TextField>
            <TextField
              required
              select
              label="Nature de l’étude"
              value={nature}
              onChange={(e) => setNature(e.target.value)}
            >
              {studyNatures.map((n) => (
                <MenuItem key={n} value={n}>
                  {n}
                </MenuItem>
              ))}
            </TextField>
            <Alert severity="info">
              Après confirmation, l’étude sera « À planifier ». Le pilote local
              pourra l’affecter à une section et à un responsable de projet.
            </Alert>
            <Stack direction="row" gap={1}>
              <Button
                type="submit"
                variant="contained"
                disabled={save.isPending || !site || !nature}
              >
                Confirmer la validation
              </Button>
              <Button
                disabled={save.isPending}
                onClick={() => {
                  setEditing(false);
                  save.reset();
                }}
              >
                Annuler
              </Button>
            </Stack>
          </Stack>
        )}
        {(save.error || detail.error || options.error) && (
          <Alert severity="error">
            {(save.error || detail.error || options.error)?.message}
          </Alert>
        )}
        {save.isSuccess && (
          <Alert severity="success">
            Étude validée et transmise pour planification.
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}
