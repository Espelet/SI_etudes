/** Edit monthly availability percentages while keeping the daily-hour limit distinct. */
import { Box, Typography } from '@mui/material';

export interface CapacityMonth {
  site_id: string;
  site: string;
  skill_id: string | null;
  speciality: string;
  month: string;
  load: string;
  added_hours?: string;
  displaced_hours?: string;
  received_hours?: string;
  capacity: string;
  excess_hours: string;
  uncertain_studies: number;
  study_references: string[];
}
const hours = (value: string) =>
  Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 4 });
export function CapacityMonths({
  rows,
  showStudies = true,
}: {
  rows: CapacityMonth[];
  showStudies?: boolean;
}) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      {!rows.length ? (
        <Typography>Aucune donnée capacitaire sur ce périmètre.</Typography>
      ) : (
        <table>
          <caption>
            Charge et capacité mensuelles par site et spécialité
          </caption>
          <thead>
            <tr>
              <th scope="col">Site</th>
              <th scope="col">Spécialité</th>
              <th scope="col">Mois</th>
              <th scope="col">Charge (h)</th>
              <th scope="col">Capacité (h)</th>
              <th scope="col">Dépassement (h)</th>
              <th scope="col">Diagnostic</th>
              {showStudies && <th scope="col">Études concernées</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.site_id}:${r.skill_id}:${r.month}`}>
                <td>{r.site}</td>
                <td>{r.speciality}</td>
                <td>{r.month.slice(0, 7)}</td>
                <td>{hours(r.load)}</td>
                <td>{hours(r.capacity)}</td>
                <td
                  style={{
                    color:
                      Number(r.excess_hours) > 0
                        ? 'var(--text-default-error)'
                        : undefined,
                  }}
                >
                  {hours(r.excess_hours)}
                </td>
                <td>
                  {r.uncertain_studies
                    ? `À confirmer : ${r.uncertain_studies} étude(s) non ventilée(s) ou non estimée(s)`
                    : Number(r.excess_hours) > 0
                      ? 'Dépassement capacitaire'
                      : 'Pas de dépassement détecté'}
                  {Number(r.load) > 0 && Number(r.capacity) === 0
                    ? ' · Aucune capacité'
                    : ''}
                </td>
                {showStudies && <td>{r.study_references.join(', ') || '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Box>
  );
}
