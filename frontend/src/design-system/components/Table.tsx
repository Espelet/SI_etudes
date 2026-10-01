/** Accessible DSFR table wrapper with caption and horizontal overflow support. */
import { useId, type ReactNode, type CSSProperties } from 'react';

export type TableProps = {
  caption: string;
  resultsId?: string;
  children: ReactNode;
  compact?: boolean;
  fixedHeader?: boolean;
  maxHeight?: CSSProperties['maxHeight'];
};
/** Owns the DSFR shell; callers supply semantic thead/tbody/tfoot and cells. */
export function Table({
  caption,
  resultsId,
  children,
  compact = false,
  fixedHeader = false,
  maxHeight,
}: TableProps) {
  const id = useId();
  return (
    <div
      className={`fr-table fr-table--multiline si-table${compact ? ' fr-table--sm' : ''}${fixedHeader ? ' si-table--fixed-header' : ''}`}
    >
      <div className="fr-table__wrapper">
        <div className="fr-table__container">
          <div
            className="fr-table__content"
            style={{ maxHeight }}
            id={resultsId}
            role="region"
            aria-labelledby={id}
            tabIndex={0}
          >
            <table>
              <caption id={id}>{caption}</caption>
              {children}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
