/**
 * Show contextual detail panels by default and dedicated pages for printable reviews.
 */
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Dialog } from '@mui/material';
import { createPortal } from 'react-dom';
import { Button } from './Button';

export type DetailViewProps = {
  open?: boolean;
  presentation?: 'panel' | 'page';
  title: string;
  hideTitle?: boolean;
  onClose: () => void;
  backLabel?: string;
  className?: string;
  children: ReactNode;
};
/** Contextual panel by default; full-page presentation for printable reviews. */
export function DetailView({
  open = true,
  presentation = 'panel',
  ...props
}: DetailViewProps) {
  if (!open) return null;
  return presentation === 'page' ? (
    <ActiveDetailView {...props} />
  ) : (
    <DetailPanel {...props} />
  );
}
function DetailPanel({
  title,
  hideTitle = false,
  onClose,
  backLabel = 'Revenir à la liste',
  children,
}: Omit<DetailViewProps, 'open'>) {
  const id = useId();
  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby={id}
      maxWidth={false}
      slotProps={{
        paper: {
          sx: {
            width: 'min(1100px, 92vw)',
            maxWidth: '92vw',
            maxHeight: '90vh',
            p: { xs: 2, md: 3 },
          },
        },
      }}
    >
      <header className="si-detail-header">
        <Button priority="tertiary" onClick={onClose}>
          {backLabel}
        </Button>
        <h2 id={id} className={hideTitle ? 'fr-sr-only' : 'fr-h3 fr-mt-2w'}>
          {title}
        </h2>
      </header>
      {children}
    </Dialog>
  );
}
function ActiveDetailView({
  title,
  hideTitle = false,
  onClose,
  backLabel = 'Revenir à la liste',
  className = '',
  children,
}: Omit<DetailViewProps, 'open'>) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previous =
      anchor.current?.closest<HTMLElement>('[data-si-detail-view]') ??
      document.getElementById('root') ??
      anchor.current?.parentElement;
    const scroll = document.scrollingElement ?? document.documentElement;
    const scrollTop = scroll.scrollTop;
    const wasHidden = previous?.hidden ?? false;
    const suspended = previous?.hasAttribute('data-si-page-suspended') ?? false;
    if (previous) {
      previous.hidden = true;
      previous.setAttribute('data-si-page-suspended', '');
    }
    heading.current?.focus();
    return () => {
      if (previous) {
        previous.hidden = wasHidden;
        if (!suspended) previous.removeAttribute('data-si-page-suspended');
      }
      scroll.scrollTop = scrollTop;
      const target = opener?.isConnected
        ? opener
        : previous?.querySelector<HTMLElement>(
            '[role="region"][tabindex], button, a[href]',
          );
      target?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <>
      <span hidden ref={anchor} />
      {createPortal(
        <main
          data-si-detail-view
          className={`fr-container fr-py-3w si-detail-view ${className}`}
          aria-labelledby={id}
        >
          <header className="si-detail-header review-screen">
            <Button priority="tertiary" onClick={onClose}>
              {backLabel}
            </Button>
            <h1
              ref={heading}
              tabIndex={-1}
              id={id}
              className={hideTitle ? 'fr-sr-only' : 'fr-h3 fr-mt-2w'}
            >
              {title}
            </h1>
          </header>
          {children}
        </main>,
        document.body,
      )}
    </>
  );
}
