/** Controlled DSFR tabs with associated panels and keyboard navigation. */
import { useId, useRef, type ReactNode } from 'react';

type TabItem<T extends string> = { value: T; label: string };
export type TabsProps<T extends string> = {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: TabItem<T>[];
  children: ReactNode;
};
/** Manual activation: arrows/Home/End move focus; Enter/Space select a panel. */
export function Tabs<T extends string>({
  label,
  value,
  onChange,
  items,
  children,
}: TabsProps<T>) {
  const id = useId();
  const activeIndex = items.findIndex((item) => item.value === value);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div className="fr-tabs si-tabs">
      <ul className="fr-tabs__list" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <li key={item.value} role="presentation">
            <button
              type="button"
              ref={(node) => {
                buttons.current[index] = node;
              }}
              id={`${id}-tab-${index}`}
              className="fr-tabs__tab"
              role="tab"
              aria-selected={value === item.value}
              aria-controls={`${id}-panel`}
              tabIndex={value === item.value ? 0 : -1}
              onClick={() => onChange(item.value)}
              onKeyDown={(event) => {
                let target: number;
                switch (event.key) {
                  case 'ArrowRight':
                    target = (index + 1) % items.length;
                    break;
                  case 'ArrowLeft':
                    target = (index - 1 + items.length) % items.length;
                    break;
                  case 'Home':
                    target = 0;
                    break;
                  case 'End':
                    target = items.length - 1;
                    break;
                  default:
                    return;
                }
                event.preventDefault();
                buttons.current[target]?.focus();
              }}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${activeIndex}`}
        tabIndex={0}
        className="fr-tabs__panel fr-tabs__panel--selected"
      >
        {children}
      </div>
    </div>
  );
}
