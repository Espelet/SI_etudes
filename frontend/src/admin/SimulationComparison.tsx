/**
 * Render comparable monthly site trajectories with shared scales and tabular
 * alternatives.
 */
import { ChartFrame, ChartLegend } from '../design-system/charts/ChartFrame';
import { chartPalette } from '../design-system/charts/palette';
import { Table as DsfrTable } from '../design-system/components';
import { useId, useState } from 'react';
import {
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { Comparison } from './SiteAssignmentWorkspace';
import type { CapacityMonth } from './CapacityMonths';
import { formatHours } from './formatHours';

export function SimulationComparison({
  result,
  selected,
  onMonth,
  updatedAt,
}: {
  result: Comparison;
  updatedAt?: number;
  selected: string[];
  onMonth: (site: string, after: CapacityMonth, before?: CapacityMonth) => void;
}) {
  const chartId = useId();
  const skills = [
    ...new Map(
      result.candidates.flatMap((c) =>
        c.after.map((r) => [r.skill_id ?? '', r.speciality] as const),
      ),
    ).entries(),
  ];
  const [skill, setSkill] = useState(skills[0]?.[0] ?? '');
  const candidates = result.candidates.filter((c) =>
    selected.includes(c.site_id),
  );
  const months = [
    ...new Set(
      candidates.flatMap((c) => [...c.before, ...c.after].map((r) => r.month)),
    ),
  ].sort();
  const scale = Math.max(
    1,
    ...candidates.flatMap((c) =>
      [...c.before, ...c.after]
        .filter((r) => (r.skill_id ?? '') === skill)
        .flatMap((r) => [Number(r.load), Number(r.capacity)]),
    ),
  );
  if (!skills.length) return null;
  return (
    <Stack gap={2}>
      <Typography variant="h6">Comparer les trajectoires mensuelles</Typography>
      <Typography variant="body2">
        Sélectionnez deux ou trois sites. Barres séparées : charge totale avant
        et après. Trait discontinu : capacité. Même calendrier et même échelle
        pour chaque site.
      </Typography>
      <TextField
        select
        label="Spécialité comparée"
        value={skill}
        onChange={(e) => setSkill(e.target.value)}
      >
        {skills.map(([id, label]) => (
          <MenuItem key={id} value={id}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      {selected.length < 2 && (
        <Typography>
          Sélectionnez au moins deux sites pour les comparer.
        </Typography>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: `repeat(${Math.max(1, candidates.length)}, minmax(0, 1fr))`,
          },
          gap: 2,
        }}
      >
        {candidates.map((c) => (
          <ChartFrame
            key={c.site_id}
            title={c.site}
            source="SI Études · simulation consultative"
            updatedAt={updatedAt}
            timestampLabel="Simulation demandée le"
            alternativeId={`${chartId}-${c.site_id}-values`}
          >
            <ChartLegend comparison />
            <Typography variant="caption">
              Échelle commune : 0 à {formatHours(String(scale))} h
            </Typography>
            {months.map((month) => {
              const before = c.before.find(
                (r) => r.month === month && (r.skill_id ?? '') === skill,
              );
              const after = c.after.find(
                (r) => r.month === month && (r.skill_id ?? '') === skill,
              );
              return (
                <Box key={month} sx={{ my: 2 }}>
                  <Typography variant="body2">{month.slice(0, 7)}</Typography>
                  {after && (
                    <Button
                      size="small"
                      onClick={() => onMonth(c.site, after, before)}
                    >
                      Voir les études — {c.site} · {month.slice(0, 7)}
                    </Button>
                  )}
                  {!after ? (
                    <Typography variant="caption">Données absentes</Typography>
                  ) : (
                    <>
                      <Box
                        role="img"
                        aria-label={`${month.slice(0, 7)} : avant ${before?.load ?? 'inconnu'}, après ${after.load}, capacité ${after.capacity} heures`}
                        sx={{
                          position: 'relative',
                          bgcolor: chartPalette.background,
                          my: 1,
                        }}
                      >
                        {before && (
                          <Box
                            sx={{
                              height: 10,
                              width: `${(Number(before.load) / scale) * 100}%`,
                              bgcolor: chartPalette.before,
                            }}
                          />
                        )}
                        <Box
                          sx={{
                            height: 10,
                            mt: 0.5,
                            width: `${(Number(after.load) / scale) * 100}%`,
                            bgcolor: chartPalette.load,
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -2,
                            bottom: -2,
                            left: `${(Number(after.capacity) / scale) * 100}%`,
                            borderLeft: '3px dashed',
                            borderColor: chartPalette.capacity,
                            boxShadow: `0 0 0 2px ${chartPalette.background}`,
                          }}
                        />
                      </Box>
                      <Typography variant="caption">
                        {before ? formatHours(before.load) : 'Non renseigné'} →{' '}
                        {formatHours(after.load)} h · capacité{' '}
                        {formatHours(after.capacity)} h{' · Ajout simulé : '}
                        {after.added_hours === undefined
                          ? 'Non renseigné'
                          : formatHours(after.added_hours)}{' '}
                        h · Report reçu :{' '}
                        {after.received_hours === undefined
                          ? 'Non renseigné'
                          : formatHours(after.received_hours)}{' '}
                        h{after.uncertain_studies ? ' · À confirmer' : ''}
                      </Typography>
                    </>
                  )}
                </Box>
              );
            })}
            <DsfrTable
              caption={`Valeurs mensuelles — ${c.site}`}
              resultsId={`${chartId}-${c.site_id}-values`}
              compact
            >
              <thead>
                <tr>
                  {[
                    'Mois',
                    'Avant (h)',
                    'Après (h)',
                    'Capacité (h)',
                    'Ajout simulé (h)',
                    'Report reçu (h)',
                    'Heures déplacées (h)',
                    'Dépassement (h)',
                    'Diagnostic',
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {months.map((month) => {
                  const before = c.before.find(
                    (r) => r.month === month && (r.skill_id ?? '') === skill,
                  );
                  const after = c.after.find(
                    (r) => r.month === month && (r.skill_id ?? '') === skill,
                  );
                  const hours = (value: string | undefined) =>
                    value === undefined ? '—' : formatHours(value);
                  return (
                    <tr key={month}>
                      <th scope="row">{month.slice(0, 7)}</th>
                      <td>{hours(before?.load)}</td>
                      <td>{hours(after?.load)}</td>
                      <td>{hours(after?.capacity)}</td>
                      <td>{hours(after?.added_hours)}</td>
                      <td>{hours(after?.received_hours)}</td>
                      <td>{hours(after?.displaced_hours)}</td>
                      <td>{hours(after?.excess_hours)}</td>
                      <td>
                        {!after
                          ? 'Données absentes'
                          : [
                              Number(after.capacity) === 0
                                ? 'Sans capacité'
                                : Number(after.excess_hours) > 0
                                  ? 'Dépassement capacitaire'
                                  : 'Sans dépassement',
                              after.uncertain_studies ? 'À confirmer' : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DsfrTable>
          </ChartFrame>
        ))}
      </Box>
    </Stack>
  );
}
