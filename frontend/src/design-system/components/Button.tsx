/** Typed DSFR action button variants preserving native button semantics. */
import type { ButtonHTMLAttributes } from 'react';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  priority?: 'primary' | 'secondary' | 'tertiary' | 'tertiary-no-outline';
  size?: 'sm' | 'md' | 'lg';
  busy?: boolean;
};

/** Actions only: navigation remains an anchor or React Router Link. */
export function Button({
  priority = 'secondary',
  size = 'md',
  busy = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={[
        'fr-btn',
        priority !== 'primary' && `fr-btn--${priority}`,
        size !== 'md' && `fr-btn--${size}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
}
