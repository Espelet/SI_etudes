import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import { defaultMonthRange, type MonthRange } from './monthRange';
export function MonthWindow({
  value,
  onChange,
}: {
  value: MonthRange;
  onChange: (v: MonthRange) => void;
}) {
  const [draft, setDraft] = useState(value);
  const index = (month: string) => {
    const [y, m] = month.split('-').map(Number);
    return y * 12 + m;
  };
  const valid =
    /^\d{4}-\d{2}$/.test(draft.from) &&
    /^\d{4}-\d{2}$/.test(draft.to) &&
    draft.from >= defaultMonthRange().from &&
    draft.from <= draft.to &&
    index(draft.to) - index(draft.from) < 18;
  return (
    <Stack gap={1} sx={{ p: 2 }}>
      <Typography variant="subtitle1">Mois affichés</Typography>
      <Typography variant="caption">
        Cadre le graphique et les lignes mensuelles uniquement ; ne modifie ni
        les études retenues ni leur planification. Jusqu’à 18 mois consécutifs.
      </Typography>
      <Stack direction="row" gap={2} flexWrap="wrap">
        <TextField
          size="small"
          type="month"
          label="Premier mois"
          value={draft.from}
          onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: defaultMonthRange().from },
          }}
        />
        <TextField
          size="small"
          type="month"
          label="Dernier mois"
          value={draft.to}
          onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: draft.from },
          }}
        />
        <Button disabled={!valid} onClick={() => onChange(draft)}>
          Afficher ces mois
        </Button>
        <Button
          onClick={() => {
            const next = defaultMonthRange();
            setDraft(next);
            onChange(next);
          }}
        >
          18 mois à partir d’aujourd’hui
        </Button>
      </Stack>
      {!valid && (
        <Alert severity="warning">
          Choisissez une période de 1 à 18 mois, à partir du mois courant.
        </Alert>
      )}
      <Typography variant="caption">
        Fenêtre affichée : {value.from} → {value.to}
      </Typography>
    </Stack>
  );
}
