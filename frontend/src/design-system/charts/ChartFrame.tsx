/** Accessible chart framing, legends and navigation to the equivalent data table. */
import { useId, type ReactNode } from 'react';
import { chartPalette } from './palette';

export function ChartLegend({ comparison = false }: { comparison?: boolean }) {
  return (
    <ul className="si-chart-legend" aria-label="Légende du graphique">
      {comparison && (
        <li>
          <span aria-hidden style={{ background: chartPalette.before }} />
          Charge avant
        </li>
      )}
      <li>
        <span aria-hidden style={{ background: chartPalette.load }} />
        {comparison ? 'Charge après (total)' : 'Charge'}
      </li>
      <li>
        <span
          aria-hidden
          className="si-chart-capacity"
          style={{ borderColor: chartPalette.capacity }}
        />
        Capacité (trait discontinu)
      </li>
      {!comparison && (
        <li>
          <span
            aria-hidden
            style={{
              background: `repeating-linear-gradient(45deg, ${chartPalette.excess} 0 3px, ${chartPalette.background} 3px 4px)`,
            }}
          />
          Dépassement (hachures)
        </li>
      )}
    </ul>
  );
}
export function ChartFrame({
  title,
  compact = false,
  source,
  updatedAt,
  timestampLabel = 'Données reçues le',
  alternativeId,
  children,
}: {
  title: string;
  compact?: boolean;
  source: string;
  updatedAt?: number;
  timestampLabel?: string;
  alternativeId: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <figure className="si-chart" aria-labelledby={id}>
      <figcaption>
        <h3 id={id} className="fr-h6">
          {title}
        </h3>
        <p className={compact ? 'fr-sr-only' : 'fr-text--sm'}>
          Unité : heures · Source : {source}
          {updatedAt ? (
            <>
              {' '}
              · {timestampLabel}{' '}
              <time dateTime={new Date(updatedAt).toISOString()}>
                {new Date(updatedAt).toLocaleString('fr-FR')}
              </time>
            </>
          ) : (
            ' · Date de lecture non disponible'
          )}
        </p>
        <a
          className="fr-link"
          href={`#${alternativeId}`}
          onClick={(event) => {
            event.preventDefault();
            const table = document.getElementById(alternativeId);
            table?.querySelectorAll('details').forEach((detail) => {
              detail.open = true;
            });
            table?.focus();
            table?.scrollIntoView?.({ block: 'start' });
          }}
        >
          Consulter les valeurs du graphique
        </a>
      </figcaption>
      {children}
    </figure>
  );
}
