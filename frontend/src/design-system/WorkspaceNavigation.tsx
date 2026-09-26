import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export type NavigationItem = {
  label: string;
} & (
  { to: string; active?: boolean } | { onClick: () => void; active: boolean }
);

/** One shared navigation for internal and external workspaces. React owns disclosure. */
export function WorkspaceNavigation({
  label,
  items,
}: {
  label: string;
  items: NavigationItem[];
}) {
  const { pathname } = useLocation();
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="si-workspace-navigation">
      <button
        type="button"
        className="fr-btn fr-btn--tertiary si-navigation-toggle"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Fermer la navigation' : 'Navigation de l’espace'}
      </button>
      <nav
        id={id}
        className={`fr-nav si-navigation${expanded ? ' si-navigation--expanded' : ''}`}
        aria-label={label}
        role="navigation"
      >
        <ul className="fr-nav__list">
          {items.map((item) => {
            const active =
              item.active ?? ('to' in item && pathname === item.to);
            return (
              <li className="fr-nav__item" key={item.label}>
                {'to' in item ? (
                  <Link
                    className="fr-nav__link"
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setExpanded(false)}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="fr-nav__link"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      item.onClick();
                      setExpanded(false);
                    }}
                  >
                    {item.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
