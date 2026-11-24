/**
 * Derive external review categories and printable selections from client-visible study
 * fields.
 */
import type { ClientStudy } from './ClientWorkspace';

export interface ExternalStudy extends ClientStudy {
  organization_id: string;
  organization: string;
  alerts: string[];
}
export interface ClientReview {
  generated_at: string;
  items: ExternalStudy[];
}
export const reviewMetrics = [
  {
    id: 'missing',
    label: 'Sans échéance communiquée',
    alerts: ['Échéance non communiquée'],
  },
  {
    id: 'overdue',
    label: 'Échéances dépassées',
    alerts: ['Échéance dépassée'],
  },
  {
    id: 'beyond',
    label: 'Engagements au-delà du besoin',
    alerts: ['Échéance au-delà du besoin'],
  },
  {
    id: 'blocked',
    label: 'Bloquées ou à replanifier',
    alerts: ['Étude bloquée', 'Étude à replanifier'],
  },
] as const;
export type ReviewMetric = (typeof reviewMetrics)[number]['id'];
export function matchesReviewMetric(
  study: ExternalStudy,
  metric: ReviewMetric,
): boolean {
  return reviewMetrics
    .find((m) => m.id === metric)!
    .alerts.some((a) => study.alerts.includes(a));
}
export function deadlineGap(study: ExternalStudy): number | null {
  if (!study.communicated_end_date) return null;
  return Math.round(
    (Date.parse(`${study.communicated_end_date}T00:00:00Z`) -
      Date.parse(`${study.requested_end_date}T00:00:00Z`)) /
      86400000,
  );
}
export function gapLabel(gap: number | null): string {
  return gap === null
    ? 'Non communiqué'
    : gap > 0
      ? `+${gap} jour${gap > 1 ? 's' : ''}`
      : 'Conforme au besoin';
}
export function publishedMessages(study: ExternalStudy) {
  return [...study.messages].sort(
    (a, b) => Date.parse(a.published_at) - Date.parse(b.published_at),
  );
}
export function defaultReviewOrder(studies: ExternalStudy[]): ExternalStudy[] {
  return [...studies].sort(
    (a, b) =>
      Number(b.alerts.length > 0) - Number(a.alerts.length > 0) ||
      (a.communicated_end_date ?? a.requested_end_date).localeCompare(
        b.communicated_end_date ?? b.requested_end_date,
      ) ||
      a.reference.localeCompare(b.reference, 'fr', { numeric: true }),
  );
}
export function reviewTableRows(studies: ExternalStudy[]) {
  return studies.map((s) => {
    const latest = publishedMessages(s).at(-1);
    return {
      ...s,
      park: s.vehicle_park,
      planned_end_date: s.communicated_end_date,
      remaining_hours: null,
      planned_hours: null,
      consumed_hours: '0',
      replanning: false,
      followup: s.alerts.join(' · ') || 'Aucune alerte',
      deadline_gap: deadlineGap(s),
      last_communication_at: latest?.published_at ?? null,
      last_communication: latest?.comment ?? '',
    };
  });
}
