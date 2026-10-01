/** Explain displaced hours and revised completion dates by study and specialty. */
import {
  Alert,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { Comparison } from './SiteAssignmentWorkspace';
import { formatHours } from './formatHours';

type Candidate = Comparison['candidates'][number];
export function SimulationDisplacements({
  candidate,
  month,
  speciality,
}: {
  candidate: Candidate;
  month?: string;
  speciality?: string;
}) {
  const moves = candidate.displacements ?? [];
  const references = [
    ...new Set(
      moves
        .filter(
          (m) =>
            (!month || m.from_month === month || m.to_month === month) &&
            (!speciality || m.speciality === speciality),
        )
        .map((m) => m.reference),
    ),
  ];
  if (!references.length)
    return (
      <Alert severity="info">Aucune étude déplacée sur ce périmètre.</Alert>
    );
  return (
    <Stack gap={1}>
      <Typography variant="body2" color="text.secondary">
        Fin estimée au mois près, en tenant compte de tous les reports de
        l’étude. Le plan réel reste inchangé.
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Conséquences sur les études déplacées">
          <caption>Conséquences sur les études déplacées</caption>
          <TableHead>
            <TableRow>
              {[
                'Étude / priorités',
                'Heures déplacées',
                'Report de fin par spécialité',
                'Fin initiale',
                'Fin simulée / impact',
              ].map((label) => (
                <TableCell key={label}>{label}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {references.map((reference) => {
              const study = candidate.studies?.find(
                (s) => s.reference === reference,
              );
              const rows = moves.filter((m) => m.reference === reference);
              const initial = study?.planned_end_date?.slice(0, 7);
              const unresolved = rows.some((m) => !m.to_month);
              const finish = [
                initial ?? '',
                ...rows.map((m) => m.to_month?.slice(0, 7) ?? ''),
              ]
                .sort()
                .at(-1);
              const delayed = initial && finish && finish > initial;
              return (
                <TableRow key={reference} hover>
                  <TableCell>
                    <Typography fontWeight={600}>{reference}</Typography>
                    <Typography variant="body2">
                      {study?.title ?? 'Étude déplacée'}
                    </Typography>
                    {study && (
                      <Typography variant="caption">
                        {study.park} ({study.park_priority}) · Étude{' '}
                        {study.priority}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {formatHours(
                      String(rows.reduce((sum, m) => sum + Number(m.hours), 0)),
                    )}{' '}
                    h
                  </TableCell>
                  <TableCell>
                    <Stack gap={0.5}>
                      {[...new Set(rows.map((m) => m.speciality))].map(
                        (label) => {
                          const grouped = rows.filter(
                            (m) => m.speciality === label,
                          );
                          const end = [
                            initial ?? '',
                            ...grouped.map(
                              (m) => m.to_month?.slice(0, 7) ?? '',
                            ),
                          ]
                            .sort()
                            .at(-1);
                          const missing = grouped.some((m) => !m.to_month);
                          return (
                            <Typography key={label} variant="body2">
                              {label} ·{' '}
                              {formatHours(
                                String(
                                  grouped.reduce(
                                    (sum, m) => sum + Number(m.hours),
                                    0,
                                  ),
                                ),
                              )}{' '}
                              h · {initial ?? 'Fin non renseignée'} →{' '}
                              {missing
                                ? 'Indéterminée (heures sans créneau)'
                                : end || 'Indéterminée'}
                            </Typography>
                          );
                        },
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>{initial ?? 'Non renseignée'}</TableCell>
                  <TableCell>
                    <Stack gap={0.5}>
                      <Typography fontWeight={600}>
                        {unresolved ? 'Indéterminée' : finish || 'Indéterminée'}
                      </Typography>
                      <Chip
                        size="small"
                        color={
                          unresolved || delayed || !initial
                            ? 'warning'
                            : 'default'
                        }
                        label={
                          unresolved
                            ? 'Heures sans créneau'
                            : !initial
                              ? 'Fin initiale à confirmer'
                              : delayed
                                ? 'Fin repoussée'
                                : 'Mois de fin conservé'
                        }
                      />
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}
