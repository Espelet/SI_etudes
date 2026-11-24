/**
 * Simulate local RP assignment and carry the selected need into the study creation
 * form.
 */
import { useState } from 'react';
import { Alert, Button, Paper, Stack, Typography } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useApi } from './api';
import { DemandFields } from './StudyForm';
import { blankDemand, useStudyOptions } from './studyFormData';
import type { Demand } from './studyFormData';
interface Candidate {
  user_id: string;
  name: string;
  section_id: string | null;
  section: string;
  eligible: boolean;
  score: string;
  skill_score: string;
  capacity_score: string;
  park_score: string;
  reasons: string[];
  first_available: string | null;
  projected_finish: string | null;
  available_after: string | null;
}
interface Recommendations {
  candidates: Candidate[];
  warnings: string[];
  capacity_weight: string;
  park_weight: string;
  start_date: string;
  end_date: string;
  remaining: string;
}
export function AssignmentWorkspace() {
  const api = useApi(),
    navigate = useNavigate(),
    options = useStudyOptions();
  const [demand, setDemand] = useState(blankDemand());
  const preview = useMutation({
    mutationFn: async (input: Demand) => ({
      input,
      result: await api<Recommendations>('/planning/assignment-preview', {
        method: 'POST',
        body: JSON.stringify({
          ...input,
          planned_end_date: input.planned_end_date || null,
        }),
      }),
    }),
  });
  const fresh =
    preview.data &&
    JSON.stringify(preview.data.input) === JSON.stringify(demand);
  return (
    <Stack gap={3}>
      <Typography variant="h5">Aide à l’affectation</Typography>
      <Typography>
        Saisissez les paramètres d’une nouvelle étude pour comparer les
        responsables disponibles. La simulation ne crée aucune étude et ne
        réserve aucune capacité.
      </Typography>
      <Stack
        component="form"
        gap={2}
        onSubmit={(e) => {
          e.preventDefault();
          preview.mutate({ ...demand });
        }}
      >
        {options.data && (
          <DemandFields
            simulation
            options={options.data}
            value={demand}
            onChange={setDemand}
          />
        )}
        <Button
          type="submit"
          variant="contained"
          disabled={!options.data || preview.isPending}
        >
          Calculer les propositions
        </Button>
      </Stack>
      {options.error && <Alert severity="error">{options.error.message}</Alert>}
      {preview.error && <Alert severity="error">{preview.error.message}</Alert>}
      {preview.isPending && (
        <Typography role="status">Calcul des propositions…</Typography>
      )}
      {preview.data && (
        <>
          {!fresh && (
            <Alert severity="warning">
              Les paramètres ont changé. Recalculez les propositions.
            </Alert>
          )}
          <Typography>
            Horizon : {preview.data.result.start_date} —{' '}
            {preview.data.result.end_date}. Charge :{' '}
            {preview.data.result.remaining} h.
          </Typography>
          <Typography>
            Score sur 100 : compétences / 50, capacité /{' '}
            {preview.data.result.capacity_weight}, expérience parc /{' '}
            {preview.data.result.park_weight}. Les candidats admissibles sont
            classés en premier, puis ceux dont les charges sont estimées.
          </Typography>
          {preview.data.result.warnings.map((w) => (
            <Alert key={w} severity="info">
              {w}
            </Alert>
          ))}
          {preview.data.result.candidates.map((c, i) => (
            <Paper key={c.user_id} variant="outlined" sx={{ p: 2 }}>
              <Stack gap={1}>
                <Typography variant="h6">
                  {i + 1}. {c.name} — {c.score}/100
                </Typography>
                <Typography>
                  Section : {c.section} · Compétences : {c.skill_score} ·
                  Capacité : {c.capacity_score} · Parc : {c.park_score}
                </Typography>
                {c.reasons.map((r) => (
                  <Typography key={r}>{r}</Typography>
                ))}
                <Typography>
                  Première disponibilité : {c.first_available ?? 'Aucune'} ·
                  Solde après affectation : {c.available_after ?? 'Inconnu'} h.
                </Typography>
                <Button
                  disabled={!fresh || preview.isPending || !c.eligible}
                  onClick={() =>
                    navigate('/administration/etudes/nouvelle', {
                      state: {
                        demand: preview.data?.input,
                        responsible_id: c.user_id,
                        section_id: c.section_id,
                      },
                    })
                  }
                >
                  Préparer l’étude avec {c.name}
                </Button>
              </Stack>
            </Paper>
          ))}
          {preview.data.result.candidates.length === 0 && (
            <Alert severity="info">
              Aucun responsable de projet actif dans ce bureau.
            </Alert>
          )}
          <Alert severity="info">
            Le choix prépare le formulaire de création. Vérifiez les
            informations, complétez les champs manquants et confirmez la
            création pour affecter l’étude. La priorité du parc enregistrée
            reste celle du référentiel.
          </Alert>
        </>
      )}
    </Stack>
  );
}
