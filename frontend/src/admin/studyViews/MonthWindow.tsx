/** Select displayed workload months independently from study deadline filters. */
import { Input, Button, Message } from '../../design-system/components';
import { useState } from 'react';
import { Stack, Typography } from '@mui/material';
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
    <Stack gap={1} sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="subtitle1">Mois affichés</Typography>
      <Stack direction="row" gap={2} flexWrap="wrap" alignItems="end">
        <Input
          type="month"
          label="Premier mois"
          value={draft.from}
          onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          min={defaultMonthRange().from}
        />
        <Input
          type="month"
          label="Dernier mois"
          value={draft.to}
          onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          min={draft.from}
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
        <Message severity="warning">
          Choisissez une période de 1 à 18 mois, à partir du mois courant.
        </Message>
      )}
    </Stack>
  );
}
