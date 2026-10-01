/** Monthly load/capacity comparison: each series keeps its own site and specialty. */
import { useId, useState } from 'react';
import { Box, MenuItem, TextField } from '@mui/material';
import type { CapacityMonth } from './CapacityMonths';
import { ChartFrame, ChartLegend } from '../design-system/charts/ChartFrame';
import { chartPalette } from '../design-system/charts/palette';
import { formatHours } from './formatHours';

export function IndicatorTrajectory({
  rows,
  alternativeId,
}: {
  rows: CapacityMonth[];
  alternativeId: string;
}) {
  const id = useId();
  const [choice, setChoice] = useState('');
  const key = (r: CapacityMonth) => JSON.stringify([r.site_id, r.skill_id]);
  const groups = [
    ...new Map(
      rows.map((r) => [key(r), `${r.site} — ${r.speciality}`]),
    ).entries(),
  ];
  const selected = groups.some(([k]) => k === choice) ? choice : groups[0]?.[0];
  const series = rows
    .filter((r) => key(r) === selected)
    .sort((a, b) => a.month.localeCompare(b.month));
  if (!series.length) return null;
  const max = Math.max(
    1,
    ...series.flatMap((r) => [Number(r.load), Number(r.capacity)]),
  );
  const width = Math.max(640, series.length * 90);
  const x = (i: number) =>
    65 + (i * (width - 105)) / Math.max(1, series.length - 1);
  const y = (n: number) => 220 - (n / max) * 180;
  const points = (field: 'load' | 'capacity') =>
    series.map((r, i) => `${x(i)},${y(Number(r[field]))}`).join(' ');
  return (
    <>
      <TextField
        select
        fullWidth
        label="Site et spécialité du graphique"
        value={selected}
        onChange={(e) => setChoice(e.target.value)}
      >
        {groups.map(([value, label]) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      <ChartFrame
        title={`Trajectoire mensuelle — ${groups.find(([k]) => k === selected)?.[1]}`}
        source="SI Études · plan filtré"
        alternativeId={alternativeId}
        compact
      >
        <ChartLegend />
        <Box
          sx={{ overflowX: 'auto' }}
          tabIndex={0}
          role="region"
          aria-label="Trajectoire mensuelle défilable"
        >
          <svg
            width={width}
            height={270}
            role="img"
            aria-labelledby={id}
            aria-describedby={alternativeId}
          >
            <title id={id}>Charge et capacité mensuelles en heures</title>
            {[0, 0.5, 1].map((p) => (
              <g key={p}>
                <line
                  x1={55}
                  x2={width - 20}
                  y1={y(max * p)}
                  y2={y(max * p)}
                  stroke={chartPalette.grid}
                />
                <text x={5} y={y(max * p)}>
                  {formatHours(max * p)}
                </text>
              </g>
            ))}
            <polyline
              points={points('load')}
              fill="none"
              stroke={chartPalette.load}
              strokeWidth={3}
            />
            <polyline
              points={points('capacity')}
              fill="none"
              stroke={chartPalette.capacity}
              strokeWidth={3}
              strokeDasharray="6 4"
            />
            {series.map((r, i) => (
              <g key={r.month}>
                <circle
                  cx={x(i)}
                  cy={y(Number(r.load))}
                  r={4}
                  fill={chartPalette.load}
                />
                <text x={x(i)} y={250} textAnchor="middle" fontSize={12}>
                  {r.month.slice(0, 7)}
                </text>
              </g>
            ))}
          </svg>
        </Box>
      </ChartFrame>
    </>
  );
}
