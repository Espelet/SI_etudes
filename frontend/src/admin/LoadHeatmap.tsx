/**
 * Compare monthly site/specialty workloads and open the selected cell’s chart and
 * contributing studies.
 */
import {
  chartPalette,
  heatColor,
  heatLegend,
} from '../design-system/charts/palette';
import { ChartFrame, ChartLegend } from '../design-system/charts/ChartFrame';
import { DetailView } from '../design-system/components';
import {
  defaultMonthRange,
  inMonthRange,
  type MonthRange,
} from './studyViews/monthRange';
import { StudyReviewWorkflow } from './StudyReviewWorkflow';
import { memo, useId, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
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
import { StudyList } from './StudyList';

const EMPTY_STUDIES: Report['studies'] = [];
const monthFormatter = new Intl.DateTimeFormat('fr-FR', {
  month: 'short',
  year: 'numeric',
});
const groupKey = (r: CapacityMonth) => JSON.stringify([r.site_id, r.skill_id]);
const monthLabel = (month: string) =>
  monthFormatter.format(new Date(`${month.slice(0, 7)}-01T12:00:00`));
function status(row: CapacityMonth): string {
  if (Number(row.capacity) === 0)
    return Number(row.load) > 0 ? 'Sans capacité' : 'Sans charge ni capacité';
  const rate = (Number(row.load) / Number(row.capacity)) * 100;
  return `${rate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
}

export function LoadHeatmap({
  rows: allRows,
  sortBy = 'speciality',
  studies = EMPTY_STUDIES,
  monthRange,
  updatedAt,
}: {
  rows: CapacityMonth[];
  sortBy?: 'speciality' | 'site';
  updatedAt?: number;
  monthRange?: MonthRange;
  studies?: Report['studies'];
}) {
  const chartId = useId();
  const alternativeId = `${chartId}-values`;
  const [selected, setSelected] = useState<{
    key: string;
    month: string;
  } | null>(null);
  const [studyId, setStudyId] = useState<string | null>(null);
  const studyDetail = studies.find((s) => s.id === studyId);
  const range = monthRange ?? defaultMonthRange();
  const { rows, months, groups, cells } = useMemo(() => {
    const rows = allRows.filter((row) =>
      inMonthRange(row.month, { from: range.from, to: range.to }),
    );
    const months = [...new Set(rows.map((r) => r.month))].sort();
    const groups = [
      ...new Map(rows.map((r) => [groupKey(r), r])).entries(),
    ].sort(
      (a, b) =>
        a[1][sortBy].localeCompare(b[1][sortBy], 'fr') ||
        a[1][sortBy === 'site' ? 'speciality' : 'site'].localeCompare(
          b[1][sortBy === 'site' ? 'speciality' : 'site'],
          'fr',
        ),
    );
    const cells = new Map(rows.map((r) => [`${groupKey(r)}/${r.month}`, r]));
    return { rows, months, groups, cells };
  }, [allRows, range.from, range.to, sortBy]);
  const series = selected
    ? months.map((month) => cells.get(`${selected.key}/${month}`))
    : [];
  const first = series.find((r) => r !== undefined);
  const selectedRow = selected
    ? cells.get(`${selected.key}/${selected.month}`)
    : undefined;
  const references = new Set(selectedRow?.study_references);
  const contributing = studies
    .filter(
      (s) => references.has(s.reference) && s.site_id === selectedRow?.site_id,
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
      <Stack direction="row" gap={2} flexWrap="wrap">
        <Box sx={{ minWidth: 240 }}>
          <Box
            aria-label="Gradient de charge de 0 à 100 %"
            sx={{
              height: 16,
              borderRadius: 1,
              background: heatLegend,
            }}
          />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption">0 %</Typography>
            <Typography variant="caption">50 %</Typography>
            <Typography variant="caption">100 %</Typography>
          </Stack>
        </Box>
        <Typography>— : donnée absente</Typography>
      </Stack>
      <HeatmapGrid
        groups={groups}
        months={months}
        cells={cells}
        onSelect={setSelected}
      />
      <DetailView
        open={Boolean(first && selected)}
        onClose={() => setSelected(null)}
        backLabel="Fermer le graphique"
        title={`${first?.site ?? ''} — ${first?.speciality ?? ''}`}
      >
        <Stack gap={2}>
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
              Charge à confirmer — disponibilité incertaine.
            </Alert>
          )}
          <ChartFrame
            title={`Charge et capacité — ${first?.site}, ${first?.speciality}`}
            source="SI Études · plan de charges filtré"
            updatedAt={updatedAt}
            alternativeId={alternativeId}
            compact
          >
            <ChartLegend />
            <Box
              sx={{ overflowX: 'auto' }}
              className="si-chart-scroll"
              tabIndex={0}
              role="region"
              aria-label="Histogramme défilable horizontalement"
            >
              <svg
                aria-describedby={alternativeId}
                width={width}
                height={height}
                role="img"
                aria-label={`Histogramme mensuel charge et capacité : ${first?.site}, ${first?.speciality}`}
              >
                <defs>
                  <pattern
                    id={`${chartId}-excess`}
                    width="6"
                    height="6"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="6" height="6" fill={chartPalette.excess} />
                    <path
                      d="M0 0L6 6"
                      stroke={chartPalette.background}
                      strokeWidth="1.5"
                    />
                  </pattern>
                </defs>
                {[0, 1, 2, 3, 4].map((i) => (
                  <g key={i}>
                    <line
                      x1={50}
                      x2={width - 10}
                      y1={y((max * i) / 4)}
                      y2={y((max * i) / 4)}
                      stroke={chartPalette.grid}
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
                    <title>{monthLabel(months[i])}</title>
                    {months[i] === selected?.month && (
                      <rect
                        x={x(i) - 35}
                        y={25}
                        width={70}
                        height={235}
                        fill={chartPalette.selected}
                      />
                    )}
                    {r ? (
                      <>
                        <rect
                          x={x(i) - 20}
                          y={y(Number(r.load))}
                          width={40}
                          height={250 - y(Number(r.load))}
                          fill={chartPalette.load}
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
                            fill={`url(#${chartId}-excess)`}
                          />
                        )}
                        <circle
                          cx={x(i)}
                          cy={y(Number(r.capacity))}
                          r={4}
                          fill={chartPalette.capacity}
                          stroke={chartPalette.background}
                          strokeWidth={2}
                        />
                        {i > 0 && series[i - 1] && (
                          <g>
                            <line
                              x1={x(i - 1)}
                              y1={y(Number(series[i - 1]?.capacity))}
                              x2={x(i)}
                              y2={y(Number(r.capacity))}
                              stroke={chartPalette.background}

                              strokeWidth={7}
                            />
                            <line
                              x1={x(i - 1)}
                              y1={y(Number(series[i - 1]?.capacity))}
                              x2={x(i)}
                              y2={y(Number(r.capacity))}
                              stroke={chartPalette.capacity}
                              strokeDasharray="6 4"
                              strokeWidth={3}
                            />
                          </g>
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
                    <rect
                      x={x(i) - 40}
                      y={20}
                      width={80}
                      height={275}
                      fill="transparent"
                      className="si-chart-month-hit"
                      onClick={() =>
                        selected &&
                        setSelected({ ...selected, month: months[i] })
                      }
                    />
                  </g>
                ))}
              </svg>
            </Box>
            <Stack
              direction="row"
              gap={1}
              flexWrap="wrap"
              role="group"
              aria-label="Choisir le mois du graphique"
            >
              {months.map((month) => (
                <Button
                  key={month}
                  size="small"
                  aria-pressed={selected?.month === month}
                  onClick={() =>
                    selected && setSelected({ ...selected, month })
                  }
                >
                  {monthLabel(month)}
                </Button>
              ))}
            </Stack>
            <Typography variant="h6">
              Études concernées — {selected && monthLabel(selected.month)}
            </Typography>
            <StudyList
              key={`${selected?.key}/${selected?.month}`}
              name="Études du mois sélectionné"
              profile="central"
              rows={contributing}
              skills={[
                ...new Map(
                  allRows.map((row) => [
                    row.skill_id,
                    { id: row.skill_id, label: row.speciality },
                  ]),
                ).values(),
              ].filter(
                (skill): skill is { id: string; label: string } =>
                  skill.id !== null,
              )}
              onSelect={setStudyId}
            />
            {!contributing.length && (
              <Typography>
                Aucune fiche d’étude disponible pour cette cellule.
              </Typography>
            )}
            <TableContainer
              id={alternativeId}
              tabIndex={0}
              className="si-chart-alternative"
            >
              <Table size="small" aria-label="Valeurs de l’histogramme">
                <caption>Valeurs de l’histogramme</caption>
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
                            ? `${status(r)} · À confirmer`
                            : status(r)
                          : 'Donnée absente'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </ChartFrame>
        </Stack>
        <DetailView
          open={!!studyDetail}
          onClose={() => setStudyId(null)}
          backLabel="Revenir aux études du mois"
          title="Fiche étude"
          hideTitle
        >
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
        </DetailView>
      </DetailView>
    </Stack>
  );
}

/** Selection changes only the detail panel; thousands of unchanged cells need not render again. */
const HeatmapGrid = memo(function HeatmapGrid({
  groups,
  months,
  cells,
  onSelect,
}: {
  groups: [string, CapacityMonth][];
  months: string[];
  cells: Map<string, CapacityMonth>;
  onSelect: (selection: { key: string; month: string }) => void;
}) {
  return (
    <TableContainer
      sx={{
        maxHeight: 560,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
      }}
    >
      <Table stickyHeader size="small" aria-label="Carte de chaleur mensuelle">
        <caption>Carte de chaleur mensuelle</caption>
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
                      <span aria-label="Donnée absente">—</span>
                    </TableCell>
                  );
                const capacity = Number(row.capacity),
                  load = Number(row.load),
                  excess = Number(row.excess_hours);
                const background = heatColor(load, capacity);
                return (
                  <TableCell key={month} sx={{ p: 0.5 }}>
                    <Button
                      onClick={() => onSelect({ key, month })}
                      aria-label={`${group.site} · ${group.speciality} · ${monthLabel(month)} : ${status(row)}, charge ${formatHours(load)} h, capacité ${formatHours(capacity)} h${row.uncertain_studies ? ', à confirmer' : ''}`}
                      sx={{
                        width: '100%',
                        minWidth: 140,
                        minHeight: 85,
                        display: 'flex',
                        flexDirection: 'column',
                        textTransform: 'none',
                        color: chartPalette.text,
                        bgcolor: background,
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
                          sx={{ color: chartPalette.text, fontWeight: 700 }}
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
  );
});
