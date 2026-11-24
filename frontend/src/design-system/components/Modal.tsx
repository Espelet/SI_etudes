/**
 * Compose DSFR modal markup with MUI focus confinement, portals and focus restoration.
 */
import { useId, type ReactNode } from 'react';
import { Modal as FocusModal } from '@mui/material';
import { Button } from './Button';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closeDisabled?: boolean;
};
/** MUI supplies only the focus trap, portal, stacking and scroll lock. No DSFR JS. */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeDisabled = false,
}: ModalProps) {
  const id = useId();
  const columns = {
    sm: 'fr-col-md-6 fr-col-lg-4',
    md: 'fr-col-md-8',
    lg: 'fr-col-lg-10',
  }[size];
  return (
    <FocusModal
      open={open}
      slotProps={{ backdrop: { invisible: true } }}
      onClose={() => {
        if (!closeDisabled) onClose();
      }}
      className="fr-modal fr-modal--opened si-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={id}
    >
      <div
        className="fr-container fr-container--fluid fr-container-md"
        tabIndex={-1}
      >
        <div className="fr-grid-row fr-grid-row--center">
          <div className={`fr-col-12 ${columns}`}>
            <div className="fr-modal__body">
              <div className="fr-modal__header">
                <Button
                  priority="tertiary-no-outline"
                  className="fr-btn--close"
                  disabled={closeDisabled}
                  onClick={onClose}
                >
                  Fermer
                </Button>
              </div>
              <div className="fr-modal__content">
                <h2 id={id} className="fr-modal__title">
                  {title}
                </h2>
                {children}
              </div>
              {footer && (
                <div className="fr-modal__footer">
                  <div className="fr-btns-group fr-btns-group--inline-md fr-btns-group--right">
                    {footer}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </FocusModal>
  );
}
