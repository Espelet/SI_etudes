import type { MonthRange } from './studyViews/monthRange';
import { useState } from 'react';
import {
  Alert,
  Box,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import type { Report, SiteAnalysis } from './ReportWorkspace';
import { LoadHeatmap } from './LoadHeatmap';

import { formatHours } from './formatHours';

function SiteMatrix({ rows, plan }: { rows: SiteAnalysis[]; plan: boolean }) {
  const [metric, setMetric] = useState<'remaining' | 'capacity'>('remaining');
  const sites = [
    ...new Map(rows.map((r) => [r.site_id, r.site])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const skillKey = (r: SiteAnalysis) => r.id.slice(r.site_id.length + 1);
  const skills = [
    ...new Map(rows.map((r) => [skillKey(r), r.label])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const cells = new Map(rows.map((r) => [`${r.site_id}/${skillKey(r)}`, r]));
  return (
    <Stack gap={2}>
      <Typography variant="h6">
        Sites × spécialités — {plan ? 'charge projetée' : 'reste à charge'}
      </Typography>
      {!plan && (
        <TextField
          select
          label="Mesure du tableau"
          value={metric}
          onChange={(e) => setMetric(e.target.value as typeof metric)}
          sx={{ maxWidth: 320 }}
        >
          <MenuItem value="remaining">Reste à charge connu (h)</MenuItem>
          <MenuItem value="capacity">Capacité sur la période (h)</MenuItem>
        </TextField>
      )}
      <Typography variant="body2" color="text.secondary">
        {plan
          ? 'Chaque cellule présente la charge et la capacité sur l’horizon. Consultez les mois pour identifier les pics de surcharge.'
          : 'Reste à charge des études de la période consultée, dans leur état actuel. Il ne représente pas des heures réalisées sur cette période.'}
      </Typography>
      {!rows.length ? (
        <Alert severity="info">
          Aucune donnée par site et spécialité sur ce périmètre.
        </Alert>
      ) : (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ maxHeight: 520 }}
        >
          <Table stickyHeader size="small" aria-label="Sites et spécialités">
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                    bgcolor: 'background.paper',
                  }}
                >
                  Site
                </TableCell>
                {skills.map(([id, label]) => (
                  <TableCell key={id} align="right">
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {sites.map(([id, name]) => (
                <TableRow key={id}>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{
                      position: 'sticky',
                      left: 0,
                      bgcolor: 'background.paper',
                      fontWeight: 600,
                    }}
                  >
                    {name}
                  </TableCell>
                  {skills.map(([skill]) => {
                    const row = cells.get(`${id}/${skill}`);
                    return (
                      <TableCell
                        key={skill}
                        align="right"
                        sx={{
                          minWidth: 150,
                          bgcolor: row?.uncertain_studies
                            ? 'warning.light'
                            : undefined,
                        }}
                      >
                        {row ? (
                          <>
                            <Typography fontWeight={600}>
                              {formatHours(plan ? row.load : row[metric])} h
                              {row.uncertain_studies &&
                              (plan || metric === 'remaining')
                                ? ' *'
                                : ''}
                            </Typography>
                            {plan && (
                              <Typography variant="caption">
                                Capacité : {formatHours(row.capacity)} h
                              </Typography>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {rows.some((r) => r.uncertain_studies > 0) && (
        <Alert severity="warning">
          * Charge à confirmer : études non estimées ou non ventilées. Les
          cellules concernées ne doivent pas être additionnées entre
          spécialités.
        </Alert>
      )}
    </Stack>
  );
}

export function CentralSummary({
  report,
  plan,
  monthRange,
}: {
  monthRange?: MonthRange;
  report: Report;
  plan: boolean;
}) {
  return (
    <Stack gap={3}>
      {plan && (
        <>
          <Typography variant="body2">
            Charge et capacité mensuelles en heures. Les filtres parc/nature
            limitent la charge observée ; la capacité reste celle du périmètre.
          </Typography>
          <LoadHeatmap
            rows={report.capacity_months ?? []}
            studies={report.studies}
            monthRange={monthRange}
          />
        </>
      )}
      {!plan && (
        <SiteMatrix rows={report.site_specialities ?? []} plan={plan} />
      )}
      <Box component="details">
        <summary>Répartition par parc et nature d’étude</summary>
        <Typography variant="caption">
          Totaux sur l’horizon complet des études retenues, indépendamment des
          mois affichés sur la carte.
        </Typography>
        <Stack gap={2} sx={{ mt: 2 }}>
          {(
            [
              ['Charge par site et parc', report.site_parks],
              ['Charge par site et nature d’étude', report.site_natures],
            ] as const
          ).map(([title, rows]) => (
            <Box key={title}>
              <Typography variant="h6">{title}</Typography>
              <TableContainer>
                <Table size="small" aria-label={title}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Site</TableCell>
                      <TableCell>
                        {title.endsWith('parc') ? 'Parc' : 'Nature'}
                      </TableCell>
                      <TableCell align="right">Études</TableCell>
                      <TableCell align="right">
                        {plan ? 'Charge projetée' : 'Reste à charge'} (h)
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows?.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.site}</TableCell>
                        <TableCell>{r.label}</TableCell>
                        <TableCell align="right">{r.studies}</TableCell>
                        <TableCell align="right">
                          {formatHours(plan ? r.load : r.remaining)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          ))}
        </Stack>
      </Box>
    </Stack>
  );
}
