import { useState } from 'react';
import {
  Box,
  Button,
  MenuItem,
  Paper,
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
}: {
  result: Comparison;
  selected: string[];
  onMonth: (site: string, after: CapacityMonth, before?: CapacityMonth) => void;
}) {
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
        Sélectionnez deux ou trois sites. Gris : charge existante · Bleu : ajout
        simulé · Orange : capacité. Même calendrier et même échelle pour chaque
        site.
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
          <Paper key={c.site_id} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">{c.site}</Typography>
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
                          bgcolor: 'action.hover',
                          my: 1,
                        }}
                      >
                        <Box
                          sx={{
                            height: 10,
                            width: `${(Number(before?.load ?? 0) / scale) * 100}%`,
                            bgcolor: 'grey.500',
                          }}
                        />
                        <Box
                          sx={{
                            height: 10,
                            mt: 0.5,
                            width: `${(Number(after.load) / scale) * 100}%`,
                            bgcolor: 'primary.main',
                          }}
                        >
                          <Box
                            sx={{
                              height: '100%',
                              width: `${Number(after.load) > 0 ? ((Number(after.load) - Number(after.added_hours ?? 0)) / Number(after.load)) * 100 : 0}%`,
                              bgcolor: 'grey.500',
                            }}
                          />
                        </Box>
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -2,
                            bottom: -2,
                            left: `${(Number(after.capacity) / scale) * 100}%`,
                            borderLeft: '2px solid',
                            borderColor: 'warning.dark',
                          }}
                        />
                      </Box>
                      <Typography variant="caption">
                        {before ? formatHours(before.load) : 'Non renseigné'} →{' '}
                        {formatHours(after.load)} h · capacité{' '}
                        {formatHours(after.capacity)} h{' · Ajout simulé : '}
                        {formatHours(
                          String(
                            Number(
                              after.added_hours ??
                                Number(after.load) - Number(before?.load ?? 0),
                            ),
                          ),
                        )}{' '}
                        h · Report reçu :{' '}
                        {formatHours(after.received_hours ?? '0')} h
                        {after.uncertain_studies ? ' · À confirmer' : ''}
                      </Typography>
                    </>
                  )}
                </Box>
              );
            })}
          </Paper>
        ))}
      </Box>
    </Stack>
  );
}
