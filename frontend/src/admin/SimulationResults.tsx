import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Chip,
  Paper,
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
import { SimulationComparison } from './SimulationComparison';
import type { CapacityMonth } from './CapacityMonths';

export function SimulationResults({ result }: { result: Comparison }) {
  const [detail, setDetail] = useState<{
    site: string;
    after: CapacityMonth;
    before?: CapacityMonth;
  } | null>(null);
  const maxExcess = Math.max(
    1,
    ...result.candidates.map((c) => Number(c.additional_excess)),
  );
  const scale = Math.max(
    1,
    ...result.candidates.flatMap((c) =>
      [...c.before, ...c.after].flatMap((r) => [
        Number(r.load),
        Number(r.capacity),
      ]),
    ),
  );
  const bar = (load: string, capacity: string, after: boolean) => (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        height: 10,
        bgcolor: 'action.hover',
        my: 0.5,
        minWidth: 130,
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: `${(Number(load) / scale) * 100}%`,
          bgcolor: after ? '#1976d2' : 'grey.500',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: -2,
          bottom: -2,
          left: `${(Number(capacity) / scale) * 100}%`,
          borderLeft: '2px solid',
          borderColor: 'warning.dark',
        }}
      />
    </Box>
  );
  return (
    <Stack gap={2}>
      <Typography variant="h6">Comparaison des sites</Typography>
      <Typography variant="body2">
        {result.start_date.slice(0, 7)} → {result.end_date.slice(0, 7)} ·{' '}
        {result.park} ({result.park_priority}) · Priorité étude :{' '}
        {result.study_priority}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Ordre proposé : présence des capacités requises, dépassement
        supplémentaire, puis qualité des données. La disponibilité d’un
        responsable reste à vérifier localement.
      </Typography>
      {result.client_deadline_exceeded && (
        <Alert severity="warning">
          La date planifiée dépasse la date souhaitée.
        </Alert>
      )}
      {!result.candidates.length && (
        <Alert severity="info">Aucun site actif disponible.</Alert>
      )}
      <SimulationComparison result={result} />
      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        fullWidth
        aria-labelledby="simulation-month-title"
      >
        <DialogTitle id="simulation-month-title">
          {detail?.site} · {detail?.after.month.slice(0, 7)} ·{' '}
          {detail?.after.speciality}
        </DialogTitle>
        <DialogContent>
          {detail && (
            <Stack gap={2}>
              <Typography>
                Charge avant :{' '}
                {detail.before
                  ? `${formatHours(detail.before.load)} h`
                  : 'Non renseignée'}{' '}
                · après : {formatHours(detail.after.load)} h
              </Typography>
              {detail.before &&
                bar(detail.before.load, detail.before.capacity, false)}
              {bar(detail.after.load, detail.after.capacity, true)}
              <Typography>
                Capacité : {formatHours(detail.after.capacity)} h · Dépassement
                après : {formatHours(detail.after.excess_hours)} h
              </Typography>
              {Number(detail.after.capacity) === 0 && (
                <Alert severity="warning">
                  Aucune capacité disponible pour cette spécialité ce mois-ci.
                </Alert>
              )}
              {!!detail.after.uncertain_studies && (
                <Alert severity="warning">
                  {detail.after.uncertain_studies} étude(s) à confirmer.
                </Alert>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>Fermer</Button>
        </DialogActions>
      </Dialog>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {result.candidates.map((c, i) => (
          <Paper
            key={c.site_id}
            variant="outlined"
            sx={{
              p: 2,
              borderTop: '4px solid',
              borderTopColor:
                c.missing_capacity.length || c.uncertain_studies
                  ? 'warning.main'
                  : Number(c.additional_excess) > 0
                    ? 'error.main'
                    : 'success.main',
            }}
          >
            <Stack gap={2}>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography variant="h6">{c.site}</Typography>
                <Chip label={`Rang ${i + 1}`} size="small" />
              </Stack>
              <Stack direction="row" gap={3}>
                <Box>
                  <Typography variant="caption">Charge ajoutée</Typography>
                  <Typography variant="h6">
                    {formatHours(c.added_hours)} h
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption">
                    Dépassement supplémentaire
                  </Typography>
                  <Typography
                    variant="h6"
                    color={
                      Number(c.additional_excess)
                        ? 'error.main'
                        : 'text.primary'
                    }
                  >
                    +{formatHours(c.additional_excess)} h
                  </Typography>
                </Box>
              </Stack>
              <Box
                aria-hidden
                sx={{ height: 8, bgcolor: 'action.hover', borderRadius: 1 }}
              >
                <Box
                  sx={{
                    width: `${(Number(c.additional_excess) / maxExcess) * 100}%`,
                    height: '100%',
                    bgcolor: 'error.main',
                    borderRadius: 1,
                  }}
                />
              </Box>
              {!Number(c.additional_excess) && (
                <Typography variant="body2">
                  Aucun dépassement supplémentaire détecté
                  {c.uncertain_studies ? ' — à confirmer' : ''}. Une surcharge
                  préexistante peut subsister.
                </Typography>
              )}
              {!!c.missing_capacity.length && (
                <Alert severity="warning">
                  Capacité absente : {c.missing_capacity.join(', ')}
                </Alert>
              )}
              {!!c.uncertain_studies && (
                <Alert severity="warning">
                  Résultat à confirmer : {c.uncertain_studies} étude(s) non
                  ventilée(s) ou non estimée(s).
                </Alert>
              )}
              {c.after.some(
                (r) => Number(r.excess_hours) > 0 || r.uncertain_studies > 0,
              ) && (
                <Box component="details">
                  <Typography component="summary" sx={{ cursor: 'pointer' }}>
                    Alertes mensuelles — {c.site}
                  </Typography>
                  <Stack alignItems="flex-start">
                    {c.after
                      .filter(
                        (r) =>
                          Number(r.excess_hours) > 0 || r.uncertain_studies > 0,
                      )
                      .sort((a, b) => a.month.localeCompare(b.month))
                      .map((r) => (
                        <Button
                          key={`${r.month}/${r.skill_id}`}
                          color="warning"
                          onClick={() =>
                            setDetail({
                              site: c.site,
                              after: r,
                              before: c.before.find(
                                (b) =>
                                  b.month === r.month &&
                                  b.skill_id === r.skill_id,
                              ),
                            })
                          }
                        >
                          {r.month.slice(0, 7)} · {r.speciality} · dépassement{' '}
                          {formatHours(r.excess_hours)} h
                          {r.uncertain_studies ? ' · À confirmer' : ''}
                        </Button>
                      ))}
                  </Stack>
                </Box>
              )}
              <Accordion disableGutters elevation={0}>
                <AccordionSummary
                  expandIcon={<span aria-hidden="true">▾</span>}
                >
                  <Typography>
                    Détail mensuel avant / après — {c.site}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="caption">
                    Gris : charge avant · Bleu : après · Repère orange :
                    capacité. Échelle identique pour tous les sites, en heures.
                  </Typography>
                  <TableContainer>
                    <Table size="small" aria-label={`Impact mensuel ${c.site}`}>
                      <TableHead>
                        <TableRow>
                          <TableCell>Mois / spécialité</TableCell>
                          <TableCell>Charge avant / après (h)</TableCell>
                          <TableCell>
                            Capacité / dépassement après (h)
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {c.after.map((r) => {
                          const before = c.before.find(
                            (b) =>
                              b.month === r.month && b.skill_id === r.skill_id,
                          );
                          return (
                            <TableRow key={`${r.month}/${r.skill_id}`}>
                              <TableCell>
                                {r.month.slice(0, 7)}
                                <Typography variant="body2">
                                  {r.speciality}
                                </Typography>
                                {r.uncertain_studies > 0 && (
                                  <Typography variant="caption">
                                    À confirmer
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                {formatHours(before?.load ?? '0')} →{' '}
                                {formatHours(r.load)}
                                {bar(before?.load ?? '0', r.capacity, false)}
                                {bar(r.load, r.capacity, true)}
                              </TableCell>
                              <TableCell>
                                {formatHours(r.capacity)} /{' '}
                                <Typography
                                  component="span"
                                  color={
                                    Number(r.excess_hours) > 0
                                      ? 'error.main'
                                      : undefined
                                  }
                                >
                                  {formatHours(r.excess_hours)}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        {!c.after.length && (
                          <TableRow>
                            <TableCell colSpan={3}>
                              Aucune donnée mensuelle.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </AccordionDetails>
              </Accordion>
            </Stack>
          </Paper>
        ))}
      </Box>
    </Stack>
  );
}
