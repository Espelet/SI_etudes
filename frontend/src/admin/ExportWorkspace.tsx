/** Expose authorized export controls as a dedicated workspace. */
import { useState } from 'react';
import { Alert, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useApi } from './api';
import { ExportActions } from './ExportActions';
import { useStudyOptions, studyNatures } from './studyFormData';

export function ExportWorkspace() {
  const api = useApi();
  const me = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => api<{ permissions: string[] }>('/users/me'),
  });
  if (me.error) return <Alert severity="error">{me.error.message}</Alert>;
  if (!me.data) return <Typography>Chargement…</Typography>;
  return me.data.permissions.includes('exports.read') ? (
    <ExportForm />
  ) : (
    <Alert severity="error">Accès aux exports non autorisé.</Alert>
  );
}
function ExportForm() {
  const options = useStudyOptions();
  const [filters, setFilters] = useState<Record<string, string>>({});
  return (
    <Stack gap={2}>
      <Typography variant="h5">Exports</Typography>
      <Typography>
        Choisissez les données de votre périmètre ou précisez les critères de
        cet export.
      </Typography>
      {options.error && <Alert severity="error">{options.error.message}</Alert>}
      <Stack direction="row" gap={2} flexWrap="wrap">
        {(
          [
            ['site', 'Site / BE', options.data?.sites ?? []],
            [
              'park',
              'Parc',
              (options.data?.parks ?? []).map((p) => ({
                ...p,
                label: `${p.label} (${p.priority})`,
              })),
            ],
            [
              'nature',
              'Nature',
              studyNatures.map((n) => ({ id: n, label: n })),
            ],
            ['priority', 'Priorité de l’étude', options.data?.priorities ?? []],
          ] as const
        ).map(([key, label, choices]) => (
          <TextField
            key={key}
            select
            label={label}
            value={filters[key] ?? ''}
            sx={{ minWidth: 200 }}
            onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
          >
            <MenuItem value="">Tous</MenuItem>
            {choices.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.label}
              </MenuItem>
            ))}
          </TextField>
        ))}
      </Stack>
      <ExportActions params={filters} />
    </Stack>
  );
}
