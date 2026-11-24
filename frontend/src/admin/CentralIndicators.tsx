import { DecisionGraphic } from './DecisionGraphic';
import { IndicatorTrajectory } from './IndicatorTrajectory';
/** Read-only indicators over the server-authorized portfolio and monthly capacity cells. */
import { useId, useState, type ReactNode } from 'react';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { DetailView } from '../design-system/components';
import { StudyList } from './StudyList';
import { StudyOverview } from './StudyOverview';
import { formatHours } from './formatHours';
import type { Report } from './ReportWorkspace';
import { defaultMonthRange, inMonthRange } from './studyViews/monthRange';
import { MonthWindow } from './studyViews/MonthWindow';

type Study = Report['studies'][number];
const portfolioStates = [
  ['OUVERTE', 'Ouvert'],
  ['A_PLANIFIER', 'À planifier'],
  ['EN_COURS', 'En cours'],
  ['A_REPLANIFIER', 'À replanifier'],
  ['BLOQUEE', 'Bloquée'],
  ['TERMINEE', 'Terminée'],
] as const;
function portfolioPercent(count: number, total: number): string {
  return total
    ? `${((100 * count) / total).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
    : '—';
}
const active = (s: Study) => s.status_code !== 'TERMINEE';
const unknownPlan = (s: Study) =>
  !s.planned_end_date || s.planned_hours == null;
const incompleteShares = (s: Study) =>
  !s.skill_distribution?.length ||
  Math.abs(
    s.skill_distribution.reduce((n, d) => n + Number(d.percentage), 0) - 100,
  ) > 0.001;
const priorityOrder = (a: Study, b: Study) =>
  a.park_priority.localeCompare(b.park_priority, 'fr', { numeric: true }) ||
  a.priority.localeCompare(b.priority, 'fr', { numeric: true }) ||
  a.reference.localeCompare(b.reference);

export function CentralIndicators({
  report,
  plan,
  filters,
  skills,
}: {
  report: Report;
  plan?: Report;
  filters: ReactNode;
  skills: { id: string; label: string }[];
}) {
  const capacityTableId = useId();
  const [range, setRange] = useState(defaultMonthRange);
  const [selection, setSelection] = useState<{
    title: string;
    rows: Study[];
  } | null>(null);
  const [detail, setDetail] = useState<Study | null>(null);
  const studies = report.studies;
  const ongoing = studies.filter(active);
  const scheduled = ongoing.filter((s) => !!s.planned_end_date);
  const onTime = scheduled.filter(
    (s) => s.planned_end_date! <= s.requested_end_date,
  );
  const delayed = scheduled.filter(
    (s) => s.planned_end_date! > s.requested_end_date,
  );
  const risky = ongoing.filter(
    (s) => s.late || s.replanning || s.status_code === 'BLOQUEE',
  );
  const missing = ongoing.filter((s) => unknownPlan(s) || incompleteShares(s));
  const excess = ongoing.filter(
    (s) =>
      s.planned_hours != null &&
      Number(s.consumed_hours) > Number(s.planned_hours),
  );
  const cells = (plan?.capacity_months ?? []).filter((r) =>
    inMonthRange(r.month, range),
  );
  const overloaded = cells.filter((r) => Number(r.load) > Number(r.capacity));
  const margins = cells.filter((r) => Number(r.capacity) > Number(r.load));
  const open = (title: string, rows: Study[]) =>
    setSelection({ title, rows: [...rows].sort(priorityOrder) });
  const capacityGroups = (overload: boolean) => {
    const groups = new Map<
      string,
      {
        label: string;
        value: number;
        references: Set<string>;
        site: string;
        uncertain: boolean;
      }
    >();
    for (const cell of cells) {
      const key = JSON.stringify([cell.site_id, cell.skill_id]);
      const row = groups.get(key) ?? {
        label: `${cell.site} — ${cell.speciality}`,
        value: 0,
        references: new Set<string>(),
        site: cell.site_id,
        uncertain: false,
      };
      row.value += Math.max(
        0,
        overload
          ? Number(cell.load) - Number(cell.capacity)
          : Number(cell.capacity) - Number(cell.load),
      );
      cell.study_references.forEach((ref) => row.references.add(ref));
      row.uncertain ||= cell.uncertain_studies > 0;
      groups.set(key, row);
    }
    return [...groups]
      .filter(([, r]) => r.value > 0)
      .sort((a, b) => b[1].value - a[1].value)
      .map(([, row]) => ({
        label: row.label + (row.uncertain ? ' · À confirmer' : ''),
        value: row.value,
        onClick: () =>
          open(
            row.label,
            studies.filter(
              (s) => s.site_id === row.site && row.references.has(s.reference),
            ),
          ),
      }));
  };
  const card = (title: string, children: ReactNode) => (
    <Paper component="section" variant="outlined" sx={{ p: 2, minWidth: 0 }}>
      <Typography component="h2" variant="h6" gutterBottom>
        {title}
      </Typography>
      {title === 'Échéances à venir' && (
        <DecisionGraphic
          title="Études à livrer par mois"
          unit="études"
          items={monthLabels.map((month) => {
            const rows = ongoing.filter((s) =>
              s.planned_end_date?.startsWith(month),
            );
            return {
              label: month,
              value: rows.length,
              onClick: () => open(month, rows),
            };
          })}
        />
      )}
      {(title === 'Surcharges' || title === 'Marges disponibles') && (
        <DecisionGraphic
          title={
            title === 'Surcharges'
              ? 'Où concentrer les arbitrages ?'
              : 'Où rechercher une marge ?'
          }
          unit="h"
          items={capacityGroups(title === 'Surcharges')}
        />
      )}
      {title === 'Adéquation des échéances au besoin' && (
        <DecisionGraphic
          title="Engagements face au besoin"
          ring
          unit="études"
          items={[
            {
              label: 'Dans le délai',
              value: onTime.length,
              onClick: () => open('Dans le délai', onTime),
            },
            {
              label: 'Après le besoin',
              value: delayed.length,
              onClick: () => open('Après le besoin', delayed),
            },
            {
              label: 'Sans date planifiée',
              value: ongoing.length - scheduled.length,
              onClick: () =>
                open(
                  'Sans date planifiée',
                  ongoing.filter((s) => !s.planned_end_date),
                ),
            },
          ]}
        />
      )}

      {children}
    </Paper>
  );
  const counter = (
    label: string,
    rows: Study[],
    value = String(rows.length),
  ) => (
    <Button
      variant="outlined"
      onClick={() => open(label, rows)}
      sx={{ textAlign: 'left', display: 'block', minWidth: 150 }}
    >
      <strong>{value}</strong>
      <br />
      {label}
      <br />
      <small>{rows.length} étude(s)</small>
    </Button>
  );
  const table = (title: string, headers: string[], rows: ReactNode[][]) => (
    <Box component="details" sx={{ overflowX: 'auto' }}>
      <summary>Détail — {title}</summary>
      <table className="si-indicator-table">
        <caption>{title}</caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <Typography>Aucune donnée dans ce périmètre.</Typography>
      )}
    </Box>
  );
  const monthLabels = [
    ...new Set(
      ongoing
        .map((s) => s.planned_end_date?.slice(0, 7))
        .filter((m): m is string => !!m && inMonthRange(m, range)),
    ),
  ].sort();
  return (
    <Stack gap={2}>
      <Typography component="h2" variant="h5">
        Indicateur
      </Typography>
      {filters}
      {card(
        'État du portefeuille',
        <>
          <Typography variant="body2">
            Base : {studies.length} études dans le portefeuille filtré.
          </Typography>
          <DecisionGraphic
            title="Répartition par statut"
            ring
            unit="études"
            items={portfolioStates.map(([code, label]) => {
              const rows = studies.filter((s) => s.status_code === code);
              return {
                label,
                value: rows.length,
                onClick: () => open(label, rows),
              };
            })}
          />
          {!studies.length && (
            <Typography>Aucune étude dans ce périmètre.</Typography>
          )}
        </>,
      )}
      {card(
        'Capacité à répondre au besoin',
        <Stack direction="row" gap={1} flexWrap="wrap">
          {counter('Fin planifiée après le besoin', delayed)}
          {counter('Prévisions incomplètes', missing)}
          <Typography>
            {plan
              ? `${overloaded.length} cellules site × spécialité × mois en surcharge`
              : 'Capacité en attente'}
          </Typography>
        </Stack>,
      )}
      <Box className="si-study-grid">
        {card(
          'Études prioritaires à surveiller',
          counter('Bloquées, en retard ou à replanifier', risky),
        )}
        {card(
          'Adéquation des échéances au besoin',
          <Stack gap={1}>
            <Typography variant="body2">
              Base : {scheduled.length} études actives avec une fin planifiée.
            </Typography>
            {counter(
              'Fin planifiée conforme au besoin',
              onTime,
              portfolioPercent(onTime.length, scheduled.length),
            )}
            {counter(
              'Sans échéance planifiée',
              ongoing.filter((s) => !s.planned_end_date),
            )}
            {table(
              'Écart au besoin',
              ['Étude', 'Fin souhaitée', 'Fin planifiée', 'Écart (jours)'],
              delayed
                .sort(priorityOrder)
                .map((s) => [
                  <Button onClick={() => setDetail(s)}>{s.reference}</Button>,
                  s.requested_end_date,
                  s.planned_end_date,
                  Math.round(
                    (Date.parse(s.planned_end_date!) -
                      Date.parse(s.requested_end_date)) /
                      86400000,
                  ),
                ]),
            )}
          </Stack>,
        )}
      </Box>
      <MonthWindow value={range} onChange={setRange} />
      {card(
        'Échéances à venir',
        table(
          'Échéances planifiées par mois, statut et priorité',
          ['Mois', 'Statut', 'Priorité parc / étude', 'Études'],
          monthLabels.flatMap((month) => {
            const buckets = new Map<string, Study[]>();
            ongoing
              .filter((s) => s.planned_end_date?.startsWith(month))
              .forEach((s) => {
                const key = `${s.status} · ${s.park_priority} / ${s.priority}`;
                buckets.set(key, [...(buckets.get(key) ?? []), s]);
              });
            return [...buckets].map(([label, rows]) => [
              month,
              rows[0].status,
              `${rows[0].park_priority} / ${rows[0].priority}`,
              <Button onClick={() => open(`${month} — ${label}`, rows)}>
                <span
                  className="si-indicator-bar"
                  style={{
                    width: `${Math.max(4, (rows.length / Math.max(1, ongoing.length)) * 180)}px`,
                  }}
                />
                {rows.length}
              </Button>,
            ]);
          }),
        ),
      )}
      {!plan ? (
        <Alert severity="info">Chargement des capacités mensuelles…</Alert>
      ) : (
        <>
          <IndicatorTrajectory rows={cells} alternativeId={capacityTableId} />
          <div id={capacityTableId} tabIndex={-1}>
            {card(
              'Charge et capacité',
              table(
                'Charge et capacité par site, spécialité et mois',
                ['Site', 'Spécialité', 'Mois', 'Charge / capacité (h)', 'Taux'],
                cells.map((r) => [
                  r.site,
                  r.speciality,
                  r.month.slice(0, 7),
                  <>
                    <span
                      className="si-indicator-bar"
                      style={{
                        width: `${Math.min(100, Number(r.capacity) ? (Number(r.load) / Number(r.capacity)) * 100 : 100)}px`,
                      }}
                    />
                    {formatHours(r.load)} / {formatHours(r.capacity)}
                  </>,
                  Number(r.capacity)
                    ? portfolioPercent(Number(r.load), Number(r.capacity))
                    : Number(r.load)
                      ? 'Sans capacité'
                      : '—',
                ]),
              ),
            )}
          </div>
          {card(
            'Surcharges',
            table(
              'Dépassements sans compensation entre sites ou spécialités',
              ['Site', 'Spécialité', 'Mois', 'Dépassement (h)', 'Études'],
              [...overloaded]
                .sort(
                  (a, b) =>
                    Number(b.load) -
                    Number(b.capacity) -
                    (Number(a.load) - Number(a.capacity)),
                )
                .map((r) => [
                  r.site,
                  r.speciality,
                  r.month.slice(0, 7),
                  formatHours(Number(r.load) - Number(r.capacity)),
                  <Button
                    onClick={() =>
                      open(
                        `${r.site} — ${r.speciality}`,
                        studies.filter(
                          (s) =>
                            s.site_id === r.site_id &&
                            r.study_references.includes(s.reference),
                        ),
                      )
                    }
                  >
                    Consulter
                  </Button>,
                ]),
            ),
          )}
          {card(
            'Marges disponibles',
            table(
              'Capacité disponible par site, spécialité et mois',
              ['Site', 'Spécialité', 'Mois', 'Marge (h)', 'Fiabilité'],
              margins.map((r) => [
                r.site,
                r.speciality,
                r.month.slice(0, 7),
                formatHours(Number(r.capacity) - Number(r.load)),
                r.uncertain_studies ? 'À confirmer' : 'Selon le plan connu',
              ]),
            ),
          )}
        </>
      )}
      {card(
        'Reste à charge',
        <Stack gap={2}>
          {(['park', 'nature', 'priority'] as const).map((key) => {
            const buckets = new Map<string, Study[]>();
            ongoing.forEach((s) => {
              const label = s[key] || 'Non renseigné';
              buckets.set(label, [...(buckets.get(label) ?? []), s]);
            });
            const title = {
              park: 'Parc',
              nature: 'Nature',
              priority: 'Priorité',
            }[key];
            return (
              <Box key={key}>
                <DecisionGraphic
                  title={`Reste à charge par ${title.toLowerCase()}`}
                  unit="h"
                  items={[...buckets].map(([label, rows]) => ({
                    label,
                    value: rows.reduce(
                      (n, s) => n + Math.max(0, Number(s.remaining_hours ?? 0)),
                      0,
                    ),
                    onClick: () => open(label, rows),
                  }))}
                />
                {table(
                  `Reste à charge par ${title.toLowerCase()}`,
                  [title, 'Reste connu (h)', 'Sans estimation'],
                  [...buckets].map(([label, rows]) => [
                    <Button onClick={() => open(label, rows)}>{label}</Button>,
                    formatHours(
                      rows.reduce(
                        (sum, s) =>
                          sum + Math.max(0, Number(s.remaining_hours ?? 0)),
                        0,
                      ),
                    ),
                    rows.filter((s) => s.remaining_hours == null).length,
                  ]),
                )}
              </Box>
            );
          })}
        </Stack>,
      )}
      {card(
        'Dépassement d’estimation',
        <>
          {counter('Consommé supérieur à l’estimation', excess)}
          {table(
            'Dépassement des heures estimées',
            ['Étude', 'Dépassement (h)'],
            excess.map((s) => [
              <Button onClick={() => setDetail(s)}>{s.reference}</Button>,
              formatHours(Number(s.consumed_hours) - Number(s.planned_hours)),
            ]),
          )}
        </>,
      )}
      {card(
        'Fiabilité des prévisions',
        <Stack direction="row" gap={1} flexWrap="wrap">
          {counter(
            'Sans estimation',
            ongoing.filter((s) => s.planned_hours == null),
          )}
          {counter(
            'Sans échéance planifiée',
            ongoing.filter((s) => !s.planned_end_date),
          )}
          {counter('Ventilation incomplète', ongoing.filter(incompleteShares))}
        </Stack>,
      )}
      <DetailView
        open={!!selection}
        title={selection?.title ?? ''}
        onClose={() => setSelection(null)}
      >
        <StudyList
          rows={selection?.rows ?? []}
          profile="central"
          skills={skills}
          onSelect={(id) => setDetail(studies.find((s) => s.id === id) ?? null)}
        />
      </DetailView>
      <DetailView
        open={!!detail}
        title="Fiche étude"
        hideTitle
        onClose={() => setDetail(null)}
      >
        {detail && <StudyOverview study={{ ...detail }} skills={skills} />}
      </DetailView>
    </Stack>
  );
}
