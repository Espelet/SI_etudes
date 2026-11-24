/** Controlled DSFR checkbox with explicit label and optional supporting text. */
import { useId, type InputHTMLAttributes, type Ref } from 'react';

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type'
> & {
  label: string;
  hint?: string;
  ref?: Ref<HTMLInputElement>;
};
/** A form value committed by the enclosing form, never an immediate action. */
export function Checkbox({ label, hint, id, ref, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  return (
    <div className="fr-checkbox-group">
      <input
        {...props}
        ref={ref}
        id={inputId}
        type="checkbox"
        aria-describedby={
          [props['aria-describedby'], hintId].filter(Boolean).join(' ') ||
          undefined
        }
      />
      <label className="fr-label" htmlFor={inputId}>
        {label}
        {hint && (
          <span className="fr-hint-text" id={hintId}>
            {hint}
          </span>
        )}
      </label>
    </div>
  );
}
