import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  dateModes,
  emptyDateFilter,
  validDateFilter,
  type DateFilter,
} from './temporal';
export function DateFilterFields({
  value,
  onChange,
  confirmedLabel = 'Date planifiée',
  fixedBasis = false,
}: {
  value: DateFilter;
  onChange: (f: DateFilter) => void;
  confirmedLabel?: string;
  fixedBasis?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <Stack gap={2}>
      {!fixedBasis && (
        <TextField
          select
          size="small"
          label="Date à filtrer"
          value={draft.basis}
          onChange={(e) =>
            setDraft({ ...draft, basis: e.target.value as DateFilter['basis'] })
          }
        >
          <MenuItem value="effective">
            Date affichée (confirmée, sinon souhaitée)
          </MenuItem>
          <MenuItem value="planned">{confirmedLabel}</MenuItem>
          <MenuItem value="requested">Date souhaitée</MenuItem>
        </TextField>
      )}
      <TextField
        select
        size="small"
        label="Condition temporelle"
        value={draft.mode}
        onChange={(e) =>
          setDraft({
            ...draft,
            mode: e.target.value as DateFilter['mode'],
            from: '',
            to: '',
          })
        }
      >
        {Object.entries(dateModes).map(([key, label]) => (
          <MenuItem key={key} value={key}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      {!['all', 'next30', 'past', 'missing'].includes(draft.mode) && (
        <TextField
          size="small"
          type={
            draft.mode === 'year'
              ? 'number'
              : draft.mode === 'month'
                ? 'month'
                : 'date'
          }
          label={
            draft.mode === 'year'
              ? 'Année'
              : draft.mode === 'month'
                ? 'Mois'
                : 'Date de référence'
          }
          value={draft.from}
          onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      )}
      {draft.mode === 'between' && (
        <TextField
          size="small"
          type="date"
          label="Jusqu’au"
          value={draft.to}
          onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      )}
      {draft.mode === 'between' && draft.to && draft.from > draft.to && (
        <Alert severity="error">La fin doit suivre le début.</Alert>
      )}
      <Typography variant="caption">
        Avant/après excluent la date saisie. Un intervalle inclut ses deux
        bornes. « Dates dépassées » ne signifie pas nécessairement étude en
        retard.
      </Typography>
      <Stack direction="row" gap={1}>
        <Button
          variant="contained"
          disabled={!validDateFilter(draft)}
          onClick={() => onChange(draft)}
        >
          Appliquer
        </Button>
        <Button
          onClick={() => {
            setDraft(emptyDateFilter);
            onChange(emptyDateFilter);
          }}
        >
          Effacer
        </Button>
      </Stack>
    </Stack>
  );
}
