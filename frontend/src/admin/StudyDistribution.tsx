/** Edit the study’s specialty percentages and submit them through the authorized API. */
import { Select, Input, Message, Button } from '../design-system/components';
import { useState } from 'react';
import { Stack, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';

export interface StudyShare {
  skill_id: string;
  percentage: string;
}
export function StudyDistribution({
  id,
  shares,
  required,
  remaining,
  skills,
  editable,
}: {
  id: string;
  shares: StudyShare[];
  required: string[];
  remaining: string | null;
  skills: { id: string; label: string }[];
  editable: boolean;
}) {
  const [draft, setDraft] = useState(
    [0, 1].map((i) => ({
      skill_id: shares[i]?.skill_id ?? required[i] ?? '',
      percentage: shares[i]?.percentage ?? '',
    })),
  );
  const api = useApi(),
    cache = useQueryClient();
  const save = useMutation({
    mutationFn: () =>
      api(`/studies/${id}/distribution`, {
        method: 'PUT',
        body: JSON.stringify({ shares: draft }),
      }),
    onSuccess: () => cache.invalidateQueries(),
  });
  const valid =
    draft.every(
      (s) =>
        s.skill_id &&
        s.percentage !== '' &&
        Number(s.percentage) >= 0 &&
        Number(s.percentage) <= 100,
    ) &&
    draft[0].skill_id !== draft[1].skill_id &&
    Math.round(draft.reduce((n, s) => n + Number(s.percentage), 0) * 100) ===
      10000;
  return (
    <Stack gap={1}>
      <Typography variant="h6">Ventilation du reste à charge</Typography>
      {shares.length ? (
        shares.map((s) => (
          <Typography key={s.skill_id}>
            {skills.find((k) => k.id === s.skill_id)?.label ?? s.skill_id} :{' '}
            {s.percentage} % ·{' '}
            {remaining === null
              ? 'Charge inconnue'
              : `${((Math.max(0, Number(remaining)) * Number(s.percentage)) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 4 })} h`}
          </Typography>
        ))
      ) : (
        <Typography>Étude non ventilée</Typography>
      )}
      {editable && (
        <Stack
          component="form"
          gap={1}
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate();
          }}
        >
          <Typography>
            Deux spécialités distinctes, total 100 %. Elles deviennent les
            spécialités requises de l’étude.
          </Typography>
          {draft.map((s, i) => (
            <Stack key={i} direction="row" gap={1}>
              <Select
                required
                label={`Spécialité ${i + 1}`}
                value={s.skill_id}
                onChange={(e) =>
                  setDraft(
                    draft.map((item, index) =>
                      index === i
                        ? { ...item, skill_id: e.target.value }
                        : item,
                    ),
                  )
                }
              >
                {skills.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </Select>
              <Input
                required
                type="number"
                label={`Pourcentage ${i + 1}`}
                value={s.percentage}
                min={0}
                max={100}
                step="0.01"
                onChange={(e) =>
                  setDraft(
                    draft.map((item, index) =>
                      index === i
                        ? { ...item, percentage: e.target.value }
                        : item,
                    ),
                  )
                }
              />
            </Stack>
          ))}
          <Typography>
            Total : {draft.reduce((n, s) => n + Number(s.percentage), 0)} %
          </Typography>
          {save.error && (
            <Message severity="error">{save.error.message}</Message>
          )}
          {save.isSuccess && (
            <Message severity="success">Ventilation enregistrée</Message>
          )}
          <Button type="submit" busy={save.isPending} disabled={!valid}>
            Enregistrer la ventilation
          </Button>
        </Stack>
      )}
    </Stack>
  );
}
