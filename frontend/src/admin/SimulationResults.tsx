/**
 * Coordinate site selection, monthly simulation details and the contributing studies.
 */
import { ChartLegend } from '../design-system/charts/ChartFrame';
import { chartPalette } from '../design-system/charts/palette';
import { DetailView } from '../design-system/components';
import { Tabs } from '../design-system/components';
import { useState } from 'react';
import {
  Button,
  Checkbox,
  FormControlLabel,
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
import { SimulationDisplacements } from './SimulationDisplacements';
import { SimulationComparison } from './SimulationComparison';
import type { CapacityMonth } from './CapacityMonths';

function changedRows(candidate: Comparison['candidates'][number]) {
  return candidate.after
    .filter((row) => {
      const before = candidate.before.find(
        (b) => b.month === row.month && b.skill_id === row.skill_id,
      );
      return !before || Number(before.load) !== Number(row.load);
    })
    .sort(
      (a, b) =>
        a.month.localeCompare(b.month) ||
        a.speciality.localeCompare(b.speciality),
    );
}

export function SimulationResults({
  result,
  updatedAt,
}: {
  result: Comparison;
  updatedAt?: number;
}) {
  const [view, setView] = useState(0);
  const [selected, setSelected] = useState(
    result.candidates.slice(0, 2).map((c) => c.site_id),
  );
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
        bgcolor: chartPalette.background,
        my: 0.5,
        minWidth: 130,
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: `${(Number(load) / scale) * 100}%`,
          bgcolor: after ? chartPalette.load : chartPalette.before,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: -2,
          bottom: -2,
          left: `${(Number(capacity) / scale) * 100}%`,
          borderLeft: '3px dashed',
          borderColor: chartPalette.capacity,
          boxShadow: `0 0 0 2px ${chartPalette.background}`,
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
        Ordre proposé : présence des capacités requises, déficit à l’échéance,
        heures déplacées, puis dépassement et qualité des données. La
        disponibilité d’un responsable reste à vérifier localement.
      </Typography>
      {result.client_deadline_exceeded && (
        <Alert severity="warning">
          La date planifiée dépasse la date souhaitée.
        </Alert>
      )}
      {!result.candidates.length && (
        <Alert severity="info">Aucun site actif disponible.</Alert>
      )}
      <Tabs
        label="Présentation de la simulation"
        value={String(view)}
        onChange={(value) => setView(Number(value))}
        items={[
          { value: '0', label: 'Choisir les sites' },
          { value: '1', label: 'Trajectoires mensuelles' },
        ]}
      >
        {view === 1 && (
          <SimulationComparison
            result={result}
            updatedAt={updatedAt}
            selected={selected}
            onMonth={(site, after, before) =>
              setDetail({ site, after, before })
            }
          />
        )}
        {view === 0 && (
          <Alert severity="info">
            Sélectionnez deux ou trois sites, puis consultez leurs trajectoires
            mensuelles. {selected.length} site(s) sélectionné(s).
          </Alert>
        )}
        <DetailView
          open={!!detail}
          onClose={() => setDetail(null)}
          backLabel="Revenir à la comparaison"
          title={`${detail?.site ?? ''} · ${detail?.after.month.slice(0, 7) ?? ''} · ${detail?.after.speciality ?? ''}`}
        >
          {detail && (
            <Stack gap={2}>
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
                <Typography variant="h6">Simulation du besoin</Typography>
                <Typography>
                  {result.park} ({result.park_priority}) · Priorité étude :{' '}
                  {result.study_priority}
                </Typography>
                <Typography>
                  Échéance cible :{' '}
                  {(result.target_date ?? result.end_date).slice(0, 7)} · Site :{' '}
                  {detail.site} · {detail.after.speciality}
                </Typography>
                <Typography variant="body2">
                  Charge totale insérée :{' '}
                  {formatHours(
                    result.candidates.find(
                      (c) => c.site_id === detail.after.site_id,
                    )?.added_hours ?? '0',
                  )}{' '}
                  h · Déficit à l’échéance :{' '}
                  {formatHours(
                    result.candidates.find(
                      (c) => c.site_id === detail.after.site_id,
                    )?.deadline_deficit ?? '0',
                  )}{' '}
                  h
                </Typography>
              </Paper>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip
                  label={`Ajout : ${formatHours(detail.after.added_hours ?? '0')} h`}
                  color="primary"
                />
                <Chip
                  label={`Déplacées : ${formatHours(detail.after.displaced_hours ?? '0')} h`}
                  color="warning"
                />
                <Chip
                  label={`Reports reçus : ${formatHours(detail.after.received_hours ?? '0')} h`}
                />
              </Stack>
              <Typography variant="h6">
                Études déplacées et nouvelles fins estimées
              </Typography>
              {result.candidates
                .filter((c) => c.site_id === detail.after.site_id)
                .map((c) => (
                  <SimulationDisplacements
                    key={c.site_id}
                    candidate={c}
                    month={detail.after.month}
                    speciality={detail.after.speciality}
                  />
                ))}
              <Typography variant="h6">Études concurrentes</Typography>
              <Typography variant="body2" color="text.secondary">
                Études du plan initial et reports reçus. Le reste à charge est
                celui de l’étude entière ; les heures retirées du mois restent
                visibles pour comprendre l’arbitrage.
              </Typography>

              <TableContainer component={Paper} variant="outlined">
                <Table size="small" aria-label="Études concurrentes du mois">
                  <caption>Études concurrentes du mois</caption>
                  <TableHead>
                    <TableRow>
                      {[
                        'Étude',
                        'Parc / priorité',
                        'Priorité étude',
                        'Statut / blocage',
                        'Fin planifiée',
                        'Reste à charge global',
                      ].map((label) => (
                        <TableCell key={label}>{label}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(
                      result.candidates.find(
                        (c) => c.site_id === detail.after.site_id,
                      )?.studies ?? []
                    )
                      .filter((s) =>
                        detail.after.study_references.includes(s.reference),
                      )
                      .sort(
                        (a, b) =>
                          a.park_priority.localeCompare(b.park_priority) ||
                          a.priority.localeCompare(b.priority),
                      )
                      .map((s) => (
                        <TableRow key={s.id} hover>
                          <TableCell>
                            <Typography fontWeight={600}>
                              {s.reference}
                            </Typography>
                            {s.title}
                          </TableCell>
                          <TableCell>
                            {s.park}{' '}
                            <Chip size="small" label={s.park_priority} />
                          </TableCell>
                          <TableCell>
                            <Chip size="small" label={s.priority} />
                          </TableCell>
                          <TableCell>
                            {s.status}
                            {s.block_reason && (
                              <Alert severity="warning">{s.block_reason}</Alert>
                            )}
                          </TableCell>
                          <TableCell>
                            {s.planned_end_date ?? 'Non planifiée'}
                          </TableCell>
                          <TableCell>
                            {s.remaining_hours === null
                              ? 'Non estimé'
                              : `${formatHours(s.remaining_hours)} h`}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
              {!detail.after.study_references.length && (
                <Alert severity="info">
                  Aucune étude concurrente identifiée pour cette spécialité ce
                  mois-ci.
                </Alert>
              )}
              <ChartLegend comparison />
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
        </DetailView>
        <Box
          sx={{
            display: view === 0 ? 'grid' : 'none',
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
                    : Number(c.deadline_deficit) > 0 ||
                        Number(c.additional_excess) > 0
                      ? 'error.main'
                      : 'success.main',
              }}
            >
              <Stack gap={2}>
                <Stack direction="row" justifyContent="space-between" gap={1}>
                  <Typography variant="h6">{c.site}</Typography>
                  <Chip label={`Rang ${i + 1}`} size="small" />
                  <FormControlLabel
                    label={`Comparer ${c.site}`}
                    control={
                      <Checkbox
                        checked={selected.includes(c.site_id)}
                        disabled={
                          !selected.includes(c.site_id) && selected.length >= 3
                        }
                        onChange={(_, checked) =>
                          setSelected((current) =>
                            checked
                              ? [...current, c.site_id]
                              : current.filter((id) => id !== c.site_id),
                          )
                        }
                      />
                    }
                  />
                </Stack>
                <Alert
                  severity={
                    c.feasibility === 'Capacité suffisante'
                      ? 'success'
                      : 'warning'
                  }
                >
                  {c.feasibility ?? 'Données insuffisantes'} · Déficit à
                  l’échéance : {formatHours(c.deadline_deficit ?? '0')} h
                </Alert>
                <Typography variant="body2">
                  Capacité libre calculée entre le début et la date souhaitée,
                  par spécialité. Une capacité suffisante reste à confirmer
                  localement avec les RP.
                </Typography>
                <Typography variant="caption">
                  Échéance cible : {result.target_date ?? result.end_date}. La
                  priorité du parc puis de l’étude détermine les heures
                  déplaçables. Le plafond mensuel reste le maximum entre MACAP
                  et charge initiale.
                </Typography>
                {!!c.displacements?.length && (
                  <Alert severity="warning">
                    {formatHours(
                      String(
                        c.displacements.reduce(
                          (sum, m) => sum + Number(m.hours),
                          0,
                        ),
                      ),
                    )}{' '}
                    h déplacées sur des études moins prioritaires. Les reports
                    peuvent dépasser leurs échéances.
                  </Alert>
                )}
                {!!c.displacements?.length && (
                  <details className="si-simulation-details">
                    <summary>
                      Conséquences sur les études déplacées — {c.site}
                    </summary>
                    <div>
                      <SimulationDisplacements candidate={c} />
                    </div>
                  </details>
                )}
                {c.budgets?.map((b) => (
                  <Typography key={b.speciality} variant="body2">
                    {b.speciality} : besoin {formatHours(b.required)} h ·
                    disponible {formatHours(b.available)} h · déficit{' '}
                    {formatHours(b.deficit)} h
                  </Typography>
                ))}
                <Typography variant="body2">
                  Dépassement préexistant :{' '}
                  {formatHours(c.existing_excess ?? '0')} h · Premier mois en
                  tension :{' '}
                  {c.after
                    .filter((r) => Number(r.excess_hours) > 0)
                    .map((r) => r.month.slice(0, 7))
                    .sort()[0] ?? 'Aucun'}
                </Typography>
                <Typography variant="body2">
                  Spécialités en tension :{' '}
                  {[
                    ...new Set(
                      c.after
                        .filter((r) => Number(r.excess_hours) > 0)
                        .map((r) => r.speciality),
                    ),
                  ].join(', ') || 'Aucune'}
                </Typography>
                <Stack direction="row" gap={3}>
                  <Box>
                    <Typography variant="caption">
                      Charge insérée avant échéance
                    </Typography>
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
                      bgcolor: chartPalette.excess,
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
                    ventilée(s), non estimée(s) ou non planifiée(s).
                  </Alert>
                )}
                {c.after.some(
                  (r) =>
                    Number(r.excess_hours) > 0 ||
                    r.uncertain_studies > 0 ||
                    Number(r.displaced_hours) > 0,
                ) && (
                  <Box component="details">
                    <Typography component="summary" sx={{ cursor: 'pointer' }}>
                      Alertes mensuelles — {c.site}
                    </Typography>
                    <Stack gap={1} sx={{ mt: 1 }}>
                      {[
                        ...new Set(
                          c.after
                            .filter(
                              (r) =>
                                Number(r.excess_hours) > 0 ||
                                r.uncertain_studies > 0 ||
                                Number(r.displaced_hours) > 0,
                            )
                            .map((r) => r.month),
                        ),
                      ]
                        .sort()
                        .map((month) => (
                          <Paper key={month} variant="outlined" sx={{ p: 1.5 }}>
                            <Typography fontWeight={600}>
                              {new Date(`${month}T12:00:00`).toLocaleDateString(
                                'fr-FR',
                                { month: 'long', year: 'numeric' },
                              )}
                            </Typography>
                            <Stack gap={1}>
                              {c.after
                                .filter(
                                  (r) =>
                                    r.month === month &&
                                    (Number(r.excess_hours) > 0 ||
                                      r.uncertain_studies > 0 ||
                                      Number(r.displaced_hours) > 0),
                                )
                                .map((r) => (
                                  <Button
                                    key={r.skill_id}
                                    variant="outlined"
                                    color="warning"
                                    sx={{
                                      justifyContent: 'space-between',
                                      textAlign: 'left',
                                    }}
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
                                    {r.month.slice(0, 7)} · {r.speciality} ·
                                    dépassement {formatHours(r.excess_hours)} h
                                    <Chip
                                      size="small"
                                      label={`${r.study_references.length} étude(s) · ${formatHours(r.displaced_hours ?? '0')} h déplacées`}
                                    />
                                  </Button>
                                ))}
                            </Stack>
                          </Paper>
                        ))}
                    </Stack>
                  </Box>
                )}
                <details className="si-simulation-details">
                  <summary>Détail mensuel avant / après — {c.site}</summary>
                  <ChartLegend comparison />
                  <div>
                    <Typography variant="caption">
                      Barres : charge totale avant et après ; trait discontinu :
                      capacité. Échelle identique pour tous les sites, en
                      heures.
                    </Typography>
                    <TableContainer>
                      <Table
                        size="small"
                        aria-label={`Impact mensuel ${c.site}`}
                      >
                        <caption>Impact mensuel {c.site}</caption>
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
                          {changedRows(c).map((r) => {
                            const before = c.before.find(
                              (b) =>
                                b.month === r.month &&
                                b.skill_id === r.skill_id,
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
                                  {before
                                    ? formatHours(before.load)
                                    : 'Non renseignée'}{' '}
                                  → {formatHours(r.load)}
                                  {before &&
                                    bar(before.load, before.capacity, false)}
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
                          {!changedRows(c).length && (
                            <TableRow>
                              <TableCell colSpan={3}>
                                Aucun changement de charge mensuelle.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </div>
                </details>
              </Stack>
            </Paper>
          ))}
        </Box>
      </Tabs>
    </Stack>
  );
}
