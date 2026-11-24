/**
 * Edit relative and absolute deadline filters using the shared temporal filter
 * contract.
 */
import { Select, Input, Message, Button } from '../../design-system/components';
import { useState } from 'react';
import { Stack, Typography } from '@mui/material';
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
        <Select
          placeholder={null}

          label="Date à filtrer"
          value={draft.basis}
          onChange={(e) =>
            setDraft({ ...draft, basis: e.target.value as DateFilter['basis'] })
          }
        >
          <option value="effective">
            Date affichée (confirmée, sinon souhaitée)
          </option>
          <option value="planned">{confirmedLabel}</option>
          <option value="requested">Date souhaitée</option>
        </Select>
      )}
      <Select
        placeholder={null}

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
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
      {!['all', 'next30', 'past', 'missing'].includes(draft.mode) && (
        <Input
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
        />
      )}
      {draft.mode === 'between' && (
        <Input
          type="date"
          label="Jusqu’au"
          value={draft.to}
          onChange={(e) => setDraft({ ...draft, to: e.target.value })}
        />
      )}
      {draft.mode === 'between' && draft.to && draft.from > draft.to && (
        <Message severity="error">La fin doit suivre le début.</Message>
      )}
      <Typography variant="caption">
        Avant/après excluent la date saisie. Un intervalle inclut ses deux
        bornes. « Dates dépassées » ne signifie pas nécessairement étude en
        retard.
      </Typography>
      <Stack direction="row" gap={1}>
        <Button
          priority="primary"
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
