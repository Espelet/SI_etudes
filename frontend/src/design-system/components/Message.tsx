/**
 * Shared information, success, warning and error messages with appropriate announcement
 * semantics.
 */
import type { ReactNode } from 'react';

export type MessageProps = {
  severity: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  children: ReactNode;
  /** Static explanatory messages need no live announcement. */
  announce?: boolean;
};
export function Message({
  severity,
  title,
  children,
  announce = true,
}: MessageProps) {
  return (
    <div
      className={`fr-alert fr-alert--${severity}${title ? '' : ' fr-alert--sm'}`}
      role={announce ? (severity === 'error' ? 'alert' : 'status') : undefined}
      aria-atomic={announce ? true : undefined}
    >
      {title && <p className="fr-alert__title">{title}</p>}
      <p>{children}</p>
    </div>
  );
}
