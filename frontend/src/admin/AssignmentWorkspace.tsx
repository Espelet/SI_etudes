import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';

interface Candidate {
  user_id: string;
  name: string;
  section: string;
  section_id: string | null;
  eligible: boolean;
  score: string;
  skill_score: string;
  capacity_score: string;
  park_score: string;
  reasons: string[];
  available_after: string | null;
  first_available: string | null;
  projected_finish: string | null;
}
interface Recommendations {
  study_id: string;
  reference: string;
  title: string;
  current_responsible_id: string;
  section_id: string;
  start_date: string;
  end_date: string;
  requested_end_date: string;
  remaining: string | null;
  park: string;
  park_priority: string;
  study_priority: string;
  capacity_weight: string;
  park_weight: string;
  warnings: string[];
  candidates: Candidate[];
  revision: string;
}

export function AssignmentWorkspace() {
  const api = useApi();
  const cache = useQueryClient();
  const [study, setStudy] = useState('');
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [reason, setReason] = useState('');
  const [decisionRevision, setDecisionRevision] = useState('');
  const studies = useQuery({
    queryKey: ['assignment-studies'],
    queryFn: () =>
      api<{ id: string; reference: string; title: string }[]>(
        '/planning/assignment-studies',
      ),
  });
  const recommendations = useQuery({
    queryKey: ['assignment', study],
    queryFn: () => api<Recommendations>(`/planning/assignment/${study}`),
    enabled: Boolean(study),
  });
  const confirm = useMutation({
    mutationFn: () =>
      api(`/planning/assignment/${study}`, {
        method: 'POST',
        body: JSON.stringify({
          user_id: selected?.user_id,
          revision: decisionRevision,
          reason,
        }),
      }),
    onSuccess: async () => {
      setSelected(null);
      setReason('');
      await Promise.all(
        [
          'assignment',
          'assignment-studies',
          'planning-report',
          'dashboard',
          'studies',
          'audit',
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
      );
    },
  });
  const data = recommendations.data;
  return (
    <Stack gap={3}>
      <Typography variant="h5">Aide à l’affectation</Typography>
      <Typography>
        Comparer les responsables du bureau d’études pour une étude ouverte,
        puis confirmer votre décision. Les études peuvent être réaffectées à une
        autre section du même bureau.
      </Typography>
      <TextField
        select
        label="Étude à affecter"
        value={study}
        onChange={(e) => {
          setStudy(e.target.value);
          setSelected(null);
          confirm.reset();
        }}
      >
        <MenuItem value="">Choisir une étude</MenuItem>
        {studies.data?.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.reference} — {s.title}
          </MenuItem>
        ))}
      </TextField>
      {[studies.error, recommendations.error, confirm.error]
        .filter(Boolean)
        .map((e, i) => (
          <Alert key={i} severity="error">
            {e?.message}
          </Alert>
        ))}
      {confirm.isSuccess && (
        <Alert severity="success">Affectation enregistrée et historisée.</Alert>
      )}
      {study && (
        <Button
          disabled={recommendations.isFetching}
          onClick={() => {
            setSelected(null);
            void recommendations.refetch();
          }}
        >
          Recalculer les propositions
        </Button>
      )}
      {recommendations.isFetching && (
        <Typography role="status">Calcul des propositions…</Typography>
      )}
      {data && (
        <>
          <Typography>
            {data.reference} — {data.title} · {data.park} ({data.park_priority})
            · Priorité étude : {data.study_priority}
          </Typography>
          <Typography>
            Reste à affecter : {data.remaining ?? 'Non estimé'} h · Horizon :{' '}
            {data.start_date} — {data.end_date} · Fin souhaitée :{' '}
            {data.requested_end_date}
          </Typography>
          <Typography>
            Score sur 100 : spécialités / 50, capacité / {data.capacity_weight},
            expérience parc / {data.park_weight}. Les priorités élevées
            renforcent le poids de la disponibilité. Les candidats admissibles
            sont placés en premier, puis ceux dont la charge est entièrement
            estimée.
          </Typography>
          {data.warnings.map((w) => (
            <Alert key={w} severity="info">
              {w}
            </Alert>
          ))}
          {data.candidates.map((c, i) => (
            <Paper key={c.user_id} variant="outlined" sx={{ p: 2 }}>
              <Stack gap={1}>
                <Typography variant="h6">
                  {i + 1}. {c.name} — {c.score}/100
                </Typography>
                <Typography>
                  Section : {c.section}
                  {c.user_id === data.current_responsible_id
                    ? ' · Responsable actuel'
                    : ''}
                </Typography>
                <Typography>
                  Spécialités : {c.skill_score} · Capacité : {c.capacity_score}{' '}
                  · Parc : {c.park_score}
                </Typography>
                {c.reasons.map((r) => (
                  <Typography key={r}>{r}</Typography>
                ))}
                <Typography>
                  Première disponibilité :{' '}
                  {c.first_available ?? 'Aucune dans l’horizon'} · Solde après
                  affectation : {c.available_after ?? 'Inconnu'} h
                </Typography>
                <Button
                  disabled={
                    !c.eligible ||
                    recommendations.isFetching ||
                    confirm.isPending ||
                    c.user_id === data.current_responsible_id
                  }
                  onClick={() => {
                    setSelected(c);
                    setDecisionRevision(data.revision);
                    setReason('');
                    confirm.reset();
                  }}
                >
                  Choisir {c.name}
                </Button>
              </Stack>
            </Paper>
          ))}
          {data.candidates.length === 0 && (
            <Alert severity="info">
              Aucun responsable de projet actif dans ce bureau. Renseignez les
              profils dans Équipe ; en développement, utilisez « Préparer les
              données de test ».
            </Alert>
          )}
        </>
      )}
      <Dialog
        open={Boolean(selected)}
        onClose={() => {
          if (!confirm.isPending) setSelected(null);
        }}
        fullWidth
      >
        <DialogTitle>Confirmer l’affectation</DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            <Typography>
              {data?.reference} sera affectée à {selected?.name}, section{' '}
              {selected?.section}. Cette décision remplace l’affectation
              actuelle.
            </Typography>
            {selected?.section_id !== data?.section_id && (
              <Alert severity="warning">
                La section de l’étude sera mise à jour pour correspondre à celle
                du responsable choisi.
              </Alert>
            )}
            {!selected?.projected_finish && (
              <Alert severity="warning">
                La tenue du délai n’est pas démontrée. Prévoyez une
                replanification si nécessaire.
              </Alert>
            )}
            <TextField
              label="Motif de la décision"
              multiline
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            {confirm.error && (
              <Alert severity="error">{confirm.error.message}</Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={confirm.isPending}
            onClick={() => setSelected(null)}
          >
            Annuler
          </Button>
          <Button
            disabled={confirm.isPending || !reason.trim()}
            onClick={() => confirm.mutate()}
          >
            Confirmer l’affectation
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
