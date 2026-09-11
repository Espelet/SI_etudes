import { StudyReviewWorkflow } from './StudyReviewWorkflow';
import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { CapacityMonth } from './CapacityMonths';
import { formatHours } from './formatHours';
import type { Report } from './ReportWorkspace';
import { StudyOverview } from './StudyOverview';

const groupKey = (r: CapacityMonth) => JSON.stringify([r.site_id, r.skill_id]);
const monthLabel = (month: string) =>
  new Date(`${month.slice(0, 7)}-01T12:00:00`).toLocaleDateString('fr-FR', {
    month: 'short',
    year: 'numeric',
  });
function status(row: CapacityMonth): string {
  if (Number(row.capacity) === 0)
    return Number(row.load) > 0 ? 'Sans capacité' : 'Sans charge ni capacité';
  const rate = (Number(row.load) / Number(row.capacity)) * 100;
  return `${rate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
}

export function LoadHeatmap({
  rows: allRows,
  studies = [],
}: {
  rows: CapacityMonth[];
  studies?: Report['studies'];
}) {
  const [selected, setSelected] = useState<{
    key: string;
    month: string;
  } | null>(null);
  const [studyId, setStudyId] = useState<string | null>(null);
  const studyDetail = studies.find((s) => s.id === studyId);
  const now = new Date();
  const firstMonth = now.getFullYear() * 12 + now.getMonth();
  const rows = allRows.filter((row) => {
    const [year, month] = row.month.split('-').map(Number);
    const index = year * 12 + month - 1;
    return index >= firstMonth && index < firstMonth + 18;
  });
  const months = [...new Set(rows.map((r) => r.month))].sort();
  const groups = [...new Map(rows.map((r) => [groupKey(r), r])).entries()].sort(
    (a, b) =>
      a[1].speciality.localeCompare(b[1].speciality, 'fr') ||
      a[1].site.localeCompare(b[1].site, 'fr'),
  );
  const cells = new Map(rows.map((r) => [`${groupKey(r)}/${r.month}`, r]));
  const series = selected
    ? months.map((month) => cells.get(`${selected.key}/${month}`))
    : [];
  const first = series.find((r) => r !== undefined);
  const selectedRow = selected
    ? cells.get(`${selected.key}/${selected.month}`)
    : undefined;
  const contributing = studies
    .filter(
      (s) =>
        selectedRow?.study_references.includes(s.reference) &&
        s.site_id === selectedRow.site_id,
    )
    .sort(
      (a, b) =>
        a.park_priority.localeCompare(b.park_priority, 'fr', {
          numeric: true,
        }) ||
        a.priority.localeCompare(b.priority, 'fr', { numeric: true }) ||
        a.reference.localeCompare(b.reference, 'fr', { numeric: true }),
    );
  const max =
    Math.max(
      1,
      ...series.flatMap((r) => (r ? [Number(r.load), Number(r.capacity)] : [])),
    ) * 1.15;
  const width = Math.max(640, months.length * 95 + 70),
    height = 300;
  const x = (index: number) =>
    65 +
    (index * (width - 90)) / Math.max(1, months.length) +
    (width - 90) / Math.max(1, months.length) / 2;
  const y = (value: number) => 250 - (value / max) * 210;
  if (!rows.length)
    return (
      <Alert severity="info">Aucune donnée capacitaire sur ce périmètre.</Alert>
    );
  return (
    <Stack gap={2}>
      <Typography variant="h6">
        Carte de chaleur — charge / capacité mensuelle
      </Typography>
      <Typography variant="body2">
        Cliquez sur un mois pour explorer l’évolution du site et de la
        spécialité. Affichage limité à 18 mois, mois courant inclus. Le mois
        courant couvre l’horizon restant.
      </Typography>
      <Stack direction="row" gap={2} flexWrap="wrap">
        <Box sx={{ minWidth: 240 }}>
          <Box
            aria-label="Gradient de charge de 0 à 100 %"
            sx={{
              height: 16,
              borderRadius: 1,
              background:
                'linear-gradient(to right, hsl(120, 75%, 85%), hsl(90, 75%, 85%), hsl(60, 75%, 85%), hsl(30, 75%, 85%), hsl(0, 75%, 85%))',
            }}
          />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption">0 %</Typography>
            <Typography variant="caption">50 %</Typography>
            <Typography variant="caption">100 %</Typography>
          </Stack>
        </Box>
        <Typography>
          Au-delà de 100 % : rouge saturé, taux réel conservé.
        </Typography>
        <Typography sx={{ color: '#854d0e' }}>
          Hachures : données à confirmer
        </Typography>
        <Typography>— : donnée absente</Typography>
      </Stack>
      <TableContainer
        sx={{
          maxHeight: 560,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
        }}
      >
        <Table
          stickyHeader
          size="small"
          aria-label="Carte de chaleur mensuelle"
        >
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  position: 'sticky',
                  left: 0,
                  zIndex: 3,
                  bgcolor: 'background.paper',
                  minWidth: 230,
                }}
              >
                Spécialité / site
              </TableCell>
              {months.map((m) => (
                <TableCell key={m} align="center">
                  {monthLabel(m)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {groups.map(([key, group]) => (
              <TableRow
                key={key}
                sx={{
                  '& > th': {
                    borderLeft: '4px solid',
                    borderLeftColor: 'primary.light',
                  },
                }}
              >
                <TableCell
                  component="th"
                  scope="row"
                  sx={{
                    position: 'sticky',
                    left: 0,
                    bgcolor: 'background.paper',
                    zIndex: 1,
                  }}
                >
                  <Typography fontWeight={600}>{group.speciality}</Typography>
                  <Typography variant="body2">{group.site}</Typography>
                </TableCell>
                {months.map((month) => {
                  const row = cells.get(`${key}/${month}`);
                  if (!row)
                    return (
                      <TableCell key={month} align="center">
                        —
                      </TableCell>
                    );
                  const capacity = Number(row.capacity),
                    load = Number(row.load),
                    excess = Number(row.excess_hours);
                  const background =
                    capacity === 0
                      ? '#f1f5f9'
                      : `hsl(${120 * (1 - Math.min(1, Math.max(0, load / capacity)))}, 75%, 85%)`;
                  return (
                    <TableCell key={month} sx={{ p: 0.5 }}>
                      <Button
                        onClick={() => setSelected({ key, month })}
                        aria-label={`${group.site} · ${group.speciality} · ${monthLabel(month)} : ${status(row)}, charge ${formatHours(load)} h, capacité ${formatHours(capacity)} h${row.uncertain_studies ? ', à confirmer' : ''}`}
                        sx={{
                          width: '100%',
                          minWidth: 140,
                          minHeight: 85,
                          display: 'flex',
                          flexDirection: 'column',
                          textTransform: 'none',
                          color: '#172033',
                          bgcolor: background,
                          backgroundImage: row.uncertain_studies
                            ? 'repeating-linear-gradient(135deg, transparent, transparent 7px, #ca8a0426 7px, #ca8a0426 10px)'
                            : undefined,
                          '&:hover': {
                            bgcolor: background,
                            outline: '2px solid',
                            outlineColor: 'primary.main',
                          },
                        }}
                      >
                        <Typography fontWeight={700}>{status(row)}</Typography>
                        <Typography variant="caption">
                          {formatHours(load)} / {formatHours(capacity)} h
                        </Typography>
                        {excess > 0 && (
                          <Typography
                            variant="caption"
                            sx={{ color: '#991b1b' }}
                          >
                            +{formatHours(excess)} h
                          </Typography>
                        )}
                        {row.uncertain_studies > 0 && (
                          <Typography variant="caption">À confirmer</Typography>
                        )}
                      </Button>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Dialog
        open={Boolean(first)}
        onClose={() => setSelected(null)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle>
          {first?.site} — {first?.speciality}
        </DialogTitle>
        <DialogContent>
          <Stack gap={2}>
            <Typography>
              Charge mensuelle (barres bleues) et capacité (ligne orange), en
              heures. Mois sélectionné :{' '}
              {selected && monthLabel(selected.month)}.
            </Typography>
            <TextField
              select
              label="Mois à examiner"
              value={selected?.month ?? ''}
              onChange={(e) =>
                selected && setSelected({ ...selected, month: e.target.value })
              }
            >
              {months.map((month) => (
                <MenuItem key={month} value={month}>
                  {monthLabel(month)}
                </MenuItem>
              ))}
            </TextField>
            {series.some((r) => r && r.uncertain_studies > 0) && (
              <Alert severity="warning">
                Des données sont à confirmer : les charges non estimées ou non
                ventilées ne permettent pas de conclure à une disponibilité
                certaine.
              </Alert>
            )}
            <Box sx={{ overflowX: 'auto' }}>
              <svg
                width={width}
                height={height}
                role="img"
                aria-label={`Histogramme mensuel charge et capacité : ${first?.site}, ${first?.speciality}`}
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <g key={i}>
                    <line
                      x1={50}
                      x2={width - 10}
                      y1={y((max * i) / 4)}
                      y2={y((max * i) / 4)}
                      stroke="#ddd"
                    />
                    <text
                      x={45}
                      y={y((max * i) / 4) + 4}
                      textAnchor="end"
                      fontSize={11}
                    >
                      {formatHours((max * i) / 4)}
                    </text>
                  </g>
                ))}
                {series.map((r, i) => (
                  <g key={months[i]}>
                    {months[i] === selected?.month && (
                      <rect
                        x={x(i) - 35}
                        y={25}
                        width={70}
                        height={235}
                        fill="#eff6ff"
                      />
                    )}
                    {r ? (
                      <>
                        <rect
                          x={x(i) - 20}
                          y={y(Number(r.load))}
                          width={40}
                          height={250 - y(Number(r.load))}
                          fill="#1976d2"
                        >
                          <title>
                            {monthLabel(r.month)} : charge {formatHours(r.load)}{' '}
                            h ; capacité {formatHours(r.capacity)} h
                          </title>
                        </rect>
                        {Number(r.excess_hours) > 0 && (
                          <rect
                            x={x(i) - 20}
                            y={y(Number(r.load))}
                            width={40}
                            height={Math.max(
                              0,
                              y(Number(r.capacity)) - y(Number(r.load)),
                            )}
                            fill="#b91c1c"
                          />
                        )}
                        <circle
                          cx={x(i)}
                          cy={y(Number(r.capacity))}
                          r={4}
                          fill="#b45309"
                        />
                        {i > 0 && series[i - 1] && (
                          <line
                            x1={x(i - 1)}
                            y1={y(Number(series[i - 1]?.capacity))}
                            x2={x(i)}
                            y2={y(Number(r.capacity))}
                            stroke="#b45309"
                            strokeWidth={3}
                          />
                        )}
                      </>
                    ) : (
                      <text x={x(i)} y={150} textAnchor="middle">
                        —
                      </text>
                    )}
                    <text x={x(i)} y={280} textAnchor="middle" fontSize={11}>
                      {monthLabel(months[i])}
                    </text>
                  </g>
                ))}
              </svg>
            </Box>
            <Typography variant="caption">
              La portion rouge indique le dépassement. Les mois absents
              interrompent la ligne de capacité.
            </Typography>
            <TableContainer>
              <Table size="small" aria-label="Valeurs de l’histogramme">
                <TableHead>
                  <TableRow>
                    {[
                      'Mois',
                      'Charge (h)',
                      'Capacité (h)',
                      'Dépassement (h)',
                      'Diagnostic',
                    ].map((label) => (
                      <TableCell key={label}>{label}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {series.map((r, i) => (
                    <TableRow
                      key={months[i]}
                      selected={months[i] === selected?.month}
                    >
                      <TableCell>{monthLabel(months[i])}</TableCell>
                      <TableCell>{r ? formatHours(r.load) : '—'}</TableCell>
                      <TableCell>{r ? formatHours(r.capacity) : '—'}</TableCell>
                      <TableCell>
                        {r ? formatHours(r.excess_hours) : '—'}
                      </TableCell>
                      <TableCell>
                        {r
                          ? r.uncertain_studies
                            ? 'À confirmer'
                            : status(r)
                          : 'Donnée absente'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Typography variant="h6">
              Études concernées — {selected && monthLabel(selected.month)}
            </Typography>
            <Typography variant="body2">
              Reste à charge global de chaque étude ; il ne correspond pas
              uniquement à sa contribution au mois et à la spécialité
              sélectionnés.
            </Typography>
            <Typography variant="caption">
              Priorité du parc puis de l’étude : P0, P1, P2. Cliquez sur une
              étude pour ouvrir sa fiche.
            </Typography>
            <TableContainer>
              <Table size="small" aria-label="Études du mois sélectionné">
                <TableHead>
                  <TableRow>
                    {[
                      'Étude',
                      'Parc / priorité',
                      'Priorité étude / statut',
                      'Responsable',
                      'Fin planifiée / souhaitée',
                      'Reste à charge',
                    ].map((label) => (
                      <TableCell key={label}>{label}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {contributing.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Button
                          onClick={() => setStudyId(s.id)}
                          sx={{ textAlign: 'left', textTransform: 'none' }}
                        >
                          {s.reference} — {s.title}
                        </Button>
                      </TableCell>
                      <TableCell>
                        {s.park} ({s.park_priority})
                      </TableCell>
                      <TableCell>
                        {s.priority} · {s.status}
                        {s.replanning ? ' · À replanifier' : ''}
                      </TableCell>
                      <TableCell>{s.responsible}</TableCell>
                      <TableCell>
                        {s.planned_end_date ?? 'Non planifiée'} /{' '}
                        {s.requested_end_date}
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
            {!contributing.length && (
              <Typography>
                Aucune fiche d’étude disponible pour cette cellule.
              </Typography>
            )}
            <Button onClick={() => setSelected(null)}>
              Fermer le graphique
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!studyDetail}
        onClose={() => setStudyId(null)}
        fullWidth
        maxWidth="md"
        aria-labelledby="heat-study-title"
      >
        <DialogTitle id="heat-study-title">Fiche étude</DialogTitle>
        <DialogContent>
          {studyDetail && (
            <StudyOverview
              study={{ ...studyDetail }}
              skills={Array.from(
                new Map(
                  rows
                    .filter((r) => r.skill_id)
                    .map((r) => [
                      r.skill_id!,
                      { id: r.skill_id!, label: r.speciality },
                    ]),
                ).values(),
              )}
            />
          )}
          {studyDetail && (
            <StudyReviewWorkflow id={studyDetail.id} transferOnly />
          )}
          <Button onClick={() => setStudyId(null)}>
            Revenir aux études du mois
          </Button>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
