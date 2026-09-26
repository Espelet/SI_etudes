import { useState } from 'react';
import {
  Button,
  Chip,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { FilterMenu } from './FilterMenu';
import { DateFilterFields } from './DateFilterFields';
import { dateFilterLabel, emptyDateFilter, type DateFilter } from './temporal';
import { planFields, studyViews } from './config';
export type FilterOptions = Record<
  string,
  {
    id: string;
    label: string;
    site_id?: string | null;
    section_id?: string | null;
  }[]
>;
export function PlanFilters({
  central,
  values,
  options,
  onChange,
  date,
  onDate,
}: {
  central: boolean;
  values: Record<string, string>;
  options: FilterOptions;
  onChange: (key: string, value: string) => void;
  date: DateFilter;
  onDate: (value: DateFilter) => void;
}) {
  const fields = studyViews[central ? 'central' : 'local'].planFilters;
  const [extra, setExtra] = useState('budget_code');
  const control = (key: string) => (
    <TextField
      size="small"
      fullWidth
      select={!planFields[key].type}
      type={planFields[key].type}
      label={planFields[key].label}
      value={values[key] ?? ''}
      onChange={(e) => onChange(key, e.target.value)}
      slotProps={
        planFields[key].type === 'date'
          ? { inputLabel: { shrink: true } }
          : undefined
      }
    >
      {!planFields[key].type && [
        <MenuItem key="all" value="">
          Tous
        </MenuItem>,
        ...(options[key] ?? [])
          .filter(
            (o) =>
              (!['section', 'responsible'].includes(key) ||
                !values.site ||
                o.site_id === values.site) &&
              (key !== 'responsible' ||
                !values.section ||
                o.section_id === values.section),
          )
          .map((o) => (
            <MenuItem key={o.id} value={o.id}>
              {o.label}
            </MenuItem>
          )),
      ]}
    </TextField>
  );
  return (
    <Stack gap={1} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="subtitle1">
        Études prises en compte dans le plan
      </Typography>
      <Stack direction="row" gap={2} flexWrap="wrap">
        {fields.map((key) => (
          <Stack key={key} direction="row" alignItems="center">
            <FilterMenu label={planFields[key].label} active={!!values[key]}>
              {control(key)}
            </FilterMenu>
          </Stack>
        ))}
        <Stack direction="row" alignItems="center">
          <FilterMenu
            label="Échéance des études"
            active={date.mode !== 'all' || date.basis !== 'effective'}
          >
            <DateFilterFields value={date} onChange={onDate} />
          </FilterMenu>
        </Stack>
        <FilterMenu
          label="Autres critères"
          active={Object.keys(values).some((key) => !fields.includes(key))}
        >
          <TextField
            select
            size="small"
            label="Critère"
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
          >
            {Object.keys(planFields)
              .filter((key) => !fields.includes(key))
              .map((key) => (
                <MenuItem key={key} value={key}>
                  {planFields[key].label}
                </MenuItem>
              ))}
          </TextField>
          {control(extra)}
        </FilterMenu>
      </Stack>
      <Stack direction="row" gap={1} flexWrap="wrap">
        {Object.entries(values)
          .filter(([, value]) => value)
          .map(([key, value]) => (
            <Chip
              size="small"
              key={key}
              label={`${planFields[key]?.label ?? key} : ${options[key]?.find((o) => o.id === value)?.label ?? value}`}
              onDelete={() => onChange(key, '')}
            />
          ))}
        {(date.mode !== 'all' || date.basis !== 'effective') && (
          <Chip
            size="small"
            label={`Échéance (${date.basis === 'planned' ? 'planifiée' : date.basis === 'requested' ? 'souhaitée' : 'affichée'}) : ${dateFilterLabel(date)}`}
            onDelete={() => onDate(emptyDateFilter)}
          />
        )}
        <Button
          size="small"
          onClick={() => {
            onChange('*', '');
            onDate(emptyDateFilter);
          }}
        >
          Réinitialiser les critères d’étude
        </Button>
      </Stack>
    </Stack>
  );
}
