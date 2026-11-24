/**
 * Compose the workload-plan filters from the same column configuration as the
 * portfolio.
 */
import { Tag } from '../../design-system/components';
import { useState, type ReactNode } from 'react';
import {
  Button,
  Checkbox,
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
  monthControl,
  sortControl,
  values,
  options,
  onChange,
  date,
  onDate,
}: {
  central: boolean;
  monthControl?: ReactNode;
  sortControl?: ReactNode;
  values: Record<string, string>;
  options: FilterOptions;
  onChange: (key: string, value: string) => void;
  date: DateFilter;
  onDate: (value: DateFilter) => void;
}) {
  const fields = studyViews[central ? 'central' : 'local'].planFilters;
  const [extra, setExtra] = useState('budget_code');
  const chosen = (key: string): string[] => {
    const value = values[key];
    return !value
      ? []
      : value.startsWith('[')
        ? (JSON.parse(value) as string[])
        : [value];
  };
  const toggle = (key: string, id: string) => {
    const current = chosen(key);
    const next = current.includes(id)
      ? current.filter((v) => v !== id)
      : [...current, id];
    onChange(key, next.length > 1 ? JSON.stringify(next) : (next[0] ?? ''));
  };
  const control = (key: string) =>
    planFields[key].type ? (
      <TextField
        size="small"
        fullWidth
        type={planFields[key].type}
        label={planFields[key].label}
        value={values[key] ?? ''}
        onChange={(e) => onChange(key, e.target.value)}
        slotProps={
          planFields[key].type === 'date'
            ? { inputLabel: { shrink: true } }
            : undefined
        }
      />
    ) : (
      <Stack
        role="group"
        aria-label={planFields[key].label}
        sx={{ maxHeight: 340, overflowY: 'auto' }}
      >
        <Button size="small" onClick={() => onChange(key, '')}>
          Tous
        </Button>
        {(options[key] ?? [])
          .filter(
            (o) =>
              (!['section', 'responsible'].includes(key) ||
                !chosen('site').length ||
                chosen('site').includes(o.site_id ?? '')) &&
              (key !== 'responsible' ||
                !chosen('section').length ||
                chosen('section').includes(o.section_id ?? '')),
          )
          .map((o) => (
            <label key={o.id} style={{ display: 'flex', alignItems: 'center' }}>
              <Checkbox
                checked={chosen(key).includes(o.id)}
                onChange={() => toggle(key, o.id)}
              />
              {o.label}
            </label>
          ))}
      </Stack>
    );
  return (
    <Stack gap={1} sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="subtitle1">Filtres du plan de charges</Typography>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        gap={2}
        alignItems={{ lg: 'end' }}
      >
        {monthControl}
        {sortControl}
      </Stack>
      <Stack direction="row" gap={1} flexWrap="wrap">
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
            <Tag
              kind="removable"
              small
              key={key}
              label={`${planFields[key]?.label ?? key} : ${
                planFields[key]?.type
                  ? value
                  : chosen(key)
                      .map(
                        (id) =>
                          options[key]?.find((o) => o.id === id)?.label ?? id,
                      )
                      .join(', ')
              }`}
              onRemove={() => onChange(key, '')}
            />
          ))}
        {(date.mode !== 'all' || date.basis !== 'effective') && (
          <Tag
            kind="removable"
            small
            label={`Échéance (${date.basis === 'planned' ? 'planifiée' : date.basis === 'requested' ? 'souhaitée' : 'affichée'}) : ${dateFilterLabel(date)}`}
            onRemove={() => onDate(emptyDateFilter)}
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
