/** Non-interactive status labels using DSFR semantic variants. */
export type BadgeProps = {
  label: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'new';
  small?: boolean;
};
/** Informational only. Use Tag or Button for interactive content. */
export function Badge({ label, tone = 'neutral', small = false }: BadgeProps) {
  return (
    <span
      className={[
        'fr-badge',
        tone !== 'neutral' && `fr-badge--${tone}`,
        small && 'fr-badge--sm',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {label}
    </span>
  );
}
