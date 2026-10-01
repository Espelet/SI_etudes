/**
 * Shared responsive workspace navigation with active routes and keyboard-operable
 * groups.
 */
import { useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export type NavigationItem = { label: string; group?: string } & (
  { to: string; active?: boolean } | { onClick: () => void; active: boolean }
);

/** Shared disclosure navigation. Permission-filtered items remain owned by callers. */
export function WorkspaceNavigation({
  label,
  items,
}: {
  label: string;
  items: NavigationItem[];
}) {
  const { pathname } = useLocation();
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const active = (item: NavigationItem) =>
    item.active ?? ('to' in item && pathname === item.to);
  const close = () => {
    setExpanded(false);
    setOpen(null);
  };
  const link = (item: NavigationItem) =>
    'to' in item ? (
      <Link
        className="fr-nav__link"
        to={item.to}
        aria-current={active(item) ? 'page' : undefined}
        onClick={close}
      >
        {item.label}
      </Link>
    ) : (
      <button
        type="button"
        className="fr-nav__link"
        aria-current={active(item) ? 'page' : undefined}
        onClick={() => {
          item.onClick();
          close();
        }}
      >
        {item.label}
      </button>
    );
  const entries: (
    { label: string; children: NavigationItem[] } | NavigationItem
  )[] = [];
  for (const item of items) {
    if (!item.group) {
      entries.push(item);
      continue;
    }
    const existing = entries.find(
      (entry) => 'children' in entry && entry.label === item.group,
    );
    if (existing && 'children' in existing) existing.children.push(item);
    else entries.push({ label: item.group, children: [item] });
  }
  return (
    <div
      className="si-workspace-navigation"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !open && expanded) {
          close();
          toggle.current?.focus();
        }
      }}
    >
      <button
        ref={toggle}
        type="button"
        className="fr-btn fr-btn--tertiary si-navigation-toggle"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => {
          setExpanded(!expanded);
          setOpen(null);
        }}
      >
        {expanded ? 'Fermer la navigation' : 'Navigation de l’espace'}
      </button>
      <nav
        id={id}
        className={`fr-nav si-navigation${expanded ? ' si-navigation--expanded' : ''}`}
        aria-label={label}
      >
        <ul className="fr-nav__list">
          {entries.map((entry, index) => (
            <li
              className="fr-nav__item"
              key={entry.label}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setOpen(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && open === entry.label) {
                  event.stopPropagation();
                  setOpen(null);
                  event.currentTarget
                    .querySelector<HTMLButtonElement>('.fr-nav__btn')
                    ?.focus();
                }
              }}
            >
              {'children' in entry ? (
                <>
                  <button
                    type="button"
                    className="fr-nav__btn"
                    aria-expanded={open === entry.label}
                    aria-controls={`${id}-group-${index}`}
                    aria-current={
                      entry.children.some(active) ? 'true' : undefined
                    }
                    onClick={() =>
                      setOpen(open === entry.label ? null : entry.label)
                    }
                  >
                    {entry.label}
                  </button>
                  <div
                    id={`${id}-group-${index}`}
                    className="fr-menu si-navigation-menu"
                    hidden={open !== entry.label}
                  >
                    <ul className="fr-menu__list">
                      {entry.children.map((item) => (
                        <li key={item.label}>{link(item)}</li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                link(entry)
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
