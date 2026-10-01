/**
 * Controlled DSFR pagination with bounded page links and current-page identification.
 */
import { Select } from './Field';

export type PaginationProps = {
  label: string;
  count: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSize?: (size: number) => void;
  resultsId: string;
};
/** Zero-based controlled state; numbered pages are one-based for readers. */
export function Pagination({
  label,
  count,
  page,
  pageSize,
  onPage,
  pageSizeOptions,
  onPageSize,
  resultsId,
}: PaginationProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(Math.max(page, 0), pages - 1);
  const numbers = new Set([0, pages - 1]);
  const start = Math.max(0, Math.min(current - 2, pages - 5));
  for (let i = start; i < Math.min(pages, start + 5); i++) numbers.add(i);
  const visible = [...numbers].sort((a, b) => a - b);
  const selectPage = (next: number) => {
    onPage(next);
    const results = document.getElementById(resultsId);
    results?.focus({ preventScroll: true });
    results?.scrollIntoView?.({ block: 'start' });
  };
  return (
    <div className="si-pagination">
      <p role="status" className="fr-text--sm">
        {count ? current * pageSize + 1 : 0}–
        {Math.min((current + 1) * pageSize, count)} sur {count}
      </p>
      {onPageSize && pageSizeOptions && (
        <Select
          label="Études par page"
          placeholder={null}
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value))}
        >
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </Select>
      )}
      {pages > 1 && (
        <nav role="navigation" className="fr-pagination" aria-label={label}>
          <ul className="fr-pagination__list">
            <li>
              <button
                type="button"
                className="fr-pagination__link fr-pagination__link--prev fr-pagination__link--lg-label"
                disabled={current === 0}
                onClick={() => selectPage(current - 1)}
                aria-label="Page précédente"
              >
                Page précédente
              </button>
            </li>
            {visible.map((number, index) => (
              <li key={number}>
                {index > 0 && number - visible[index - 1] > 1 && (
                  <span className="fr-pagination__link" aria-hidden="true">
                    …
                  </span>
                )}
                <button
                  type="button"
                  className="fr-pagination__link"
                  aria-label={`Page ${number + 1}`}
                  aria-current={number === current ? 'page' : undefined}
                  onClick={() => selectPage(number)}
                >
                  {number + 1}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="fr-pagination__link fr-pagination__link--next fr-pagination__link--lg-label"
                disabled={current === pages - 1}
                onClick={() => selectPage(current + 1)}
                aria-label="Page suivante"
              >
                Page suivante
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
