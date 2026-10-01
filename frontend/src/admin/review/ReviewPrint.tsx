/** Render a non-interactive external review and selected study annexes for printing. */
import './reviewPrint.css';
import { displayDate } from '../project/types';
import {
  deadlineGap,
  gapLabel,
  matchesReviewMetric,
  publishedMessages,
  reviewMetrics,
  type ExternalStudy,
} from '../superClientReviewData';

const dateLabel = (value: string | null) =>
  value ? displayDate(value) : 'Non communiquée';
export function ReviewPrint({
  items,
  generatedAt,
  scope,
  grouped,
  annexes,
}: {
  items: ExternalStudy[];
  generatedAt: string;
  scope: string;
  grouped: boolean;
  annexes: boolean;
}) {
  const organizations = [...new Set(items.map((s) => s.organization))].sort(
    (a, b) => a.localeCompare(b, 'fr'),
  );
  const groups: [string, ExternalStudy[]][] = grouped
    ? organizations.map((org) => [
        org,
        items.filter((s) => s.organization === org),
      ])
    : [['Études sélectionnées', items]];
  return (
    <section
      id="super-client-review"
      className="review-print"
      aria-label="Document imprimable"
    >
      <div className="review-cover">
        <p>SI Études</p>
        <h1>Revue des études clients</h1>
        <p>
          Situation à la date de génération :{' '}
          <strong>{new Date(generatedAt).toLocaleString('fr-FR')}</strong>
        </p>
        <p>
          {scope} · <strong>{items.length} études</strong> ·{' '}
          {organizations.length} organismes
        </p>
        <div className="review-statistics">
          {reviewMetrics.map((metric) => (
            <div key={metric.id}>
              <strong>
                {items.filter((s) => matchesReviewMetric(s, metric.id)).length}
              </strong>
              {metric.label}
            </div>
          ))}
        </div>
        <p className="muted">
          Une étude peut relever de plusieurs indicateurs ; les nombres ne
          s’additionnent pas.
        </p>
        <h2>Organismes représentés</h2>
        <ul className="org-list">
          {organizations.map((org) => (
            <li key={org}>
              {org} — {items.filter((s) => s.organization === org).length}{' '}
              étude(s)
            </li>
          ))}
        </ul>
        <p>
          {grouped
            ? 'Tableau regroupé par organisme.'
            : 'Tableau dans l’ordre retenu pour cette impression.'}{' '}
          {annexes
            ? 'Fiches détaillées et communications publiées en annexe.'
            : 'Sans annexes détaillées.'}
        </p>
        <p className="muted">
          Les dates indiquent le besoin exprimé et le dernier engagement
          communiqué. Cette revue ne modifie aucune étude.
        </p>
      </div>
      {groups.map(([label, studies]) => (
        <div className="review-group" key={label}>
          <h2>
            {label} · {studies.length} étude(s)
          </h2>
          <table>
            <caption>Études de la revue — {label}</caption>
            <thead>
              <tr>
                {[
                  'Statut',
                  'Étude',
                  'Organisme',
                  'Parc',
                  'Nature',
                  'Priorité',
                  'Date souhaitée',
                  'Échéance communiquée',
                  'Écart au besoin',
                  'Dernière communication',
                ].map((label, index) => (
                  <th
                    scope="col"
                    className={
                      index === 1
                        ? 'study-column'
                        : index === 9
                          ? 'communication-column'
                          : undefined
                    }
                    key={label}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {studies.map((s) => {
                const latest = publishedMessages(s).at(-1);
                return (
                  <tr key={s.id}>
                    <td>{s.status}</td>
                    <td>
                      <strong>{s.reference}</strong>
                      <small>{s.title}</small>
                    </td>
                    <td>{s.organization}</td>
                    <td>{s.vehicle_park}</td>
                    <td>{s.nature ?? 'À qualifier'}</td>
                    <td>{s.priority}</td>
                    <td>{dateLabel(s.requested_end_date)}</td>
                    <td>{dateLabel(s.communicated_end_date)}</td>
                    <td>{gapLabel(deadlineGap(s))}</td>
                    <td>
                      {latest ? (
                        <>
                          {new Date(latest.published_at).toLocaleDateString(
                            'fr-FR',
                          )}
                          <small>
                            {latest.comment.slice(0, 140)}
                            {latest.comment.length > 140 ? '…' : ''}
                          </small>
                        </>
                      ) : (
                        'Aucun commentaire communiqué'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
      {annexes &&
        groups
          .flatMap(([, studies]) => studies)
          .map((s) => (
            <article className="review-appendix" key={s.id}>
              <h2>
                {s.reference} — {s.title}
              </h2>
              <p>
                {s.organization} · {s.vehicle_park} ·{' '}
                {s.nature ?? 'À qualifier'} · {s.priority} · {s.status}
              </p>
              <p>
                Besoin : {dateLabel(s.requested_end_date)} · Échéance
                communiquée : {dateLabel(s.communicated_end_date)} ·{' '}
                {gapLabel(deadlineGap(s))}
              </p>
              <p>{s.alerts.join(' · ') || 'Aucune alerte de suivi'}</p>
              <h3>Besoin exprimé</h3>
              <p>{s.description}</p>
              <p>
                Contact : {s.technical_contact} · Bénéficiaire : {s.beneficiary}{' '}
                · Code budgétaire : {s.budget_code}
              </p>
              <h3>Communications publiées</h3>
              {publishedMessages(s).map((message, index) => (
                <p key={index}>
                  {new Date(message.published_at).toLocaleString('fr-FR')} —{' '}
                  {message.comment}
                </p>
              ))}
              {!s.messages.length && <p>Aucun commentaire communiqué.</p>}
            </article>
          ))}
    </section>
  );
}
