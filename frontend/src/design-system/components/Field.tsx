/**
 * Shared labeled DSFR input and select fields with linked hints and validation
 * messages.
 */
import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from 'react';

type Common = {
  label: string;
  hint?: string;
  error?: string;
  success?: string;
};
export type InputProps = Common &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>;
export type SelectProps = Common &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'multiple'> & {
    placeholder?: string | null;
  };
export type TextareaProps = Common &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

type FrameProps = Common & {
  id: string;
  kind: 'input' | 'select';
  disabled?: boolean;
  required?: boolean;
  children: ReactNode;
};
function FieldFrame({
  id,
  kind,
  label,
  hint,
  error,
  success,
  disabled,
  required,
  children,
}: FrameProps) {
  return (
    <div
      className={[
        `fr-${kind}-group`,
        'si-field',
        disabled && `fr-${kind}-group--disabled`,
        error
          ? `fr-${kind}-group--error`
          : success && `fr-${kind}-group--valid`,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <label className="fr-label" htmlFor={id}>
        <span id={`${id}-label`}>{label}</span>
        {(hint || required) && (
          <span className="fr-hint-text" id={`${id}-hint`}>
            {hint}
            {hint && required ? ' ' : ''}
            {required ? 'Champ obligatoire.' : ''}
          </span>
        )}
      </label>
      {children}
      <div
        id={`${id}-messages`}
        className="fr-messages-group"
        aria-live="polite"
        aria-atomic="true"
      >
        {(error || success) && (
          <p className={`fr-message fr-message--${error ? 'error' : 'valid'}`}>
            {error || success}
          </p>
        )}
      </div>
    </div>
  );
}
function descriptions(id: string, hint: boolean, extra?: string) {
  return [hint && `${id}-hint`, `${id}-messages`, extra]
    .filter(Boolean)
    .join(' ');
}
export function Input({
  label,
  hint,
  error,
  success,
  id: suppliedId,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId(),
    id = suppliedId ?? generatedId;
  return (
    <FieldFrame
      {...{ id, label, hint, error, success }}
      kind="input"
      disabled={props.disabled}
      required={props.required}
    >
      <input
        {...props}
        id={id}
        className={`fr-input ${className}`}
        aria-labelledby={`${id}-label`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={descriptions(
          id,
          !!hint || !!props.required,
          props['aria-describedby'],
        )}
      />
    </FieldFrame>
  );
}
export function Select({
  label,
  hint,
  error,
  success,
  id: suppliedId,
  placeholder = 'Sélectionner une valeur',
  className = '',
  children,
  ...props
}: SelectProps) {
  const generatedId = useId(),
    id = suppliedId ?? generatedId;
  return (
    <FieldFrame
      {...{ id, label, hint, error, success }}
      kind="select"
      disabled={props.disabled}
      required={props.required}
    >
      <select
        {...props}
        id={id}
        className={`fr-select ${className}`}
        aria-labelledby={`${id}-label`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={descriptions(
          id,
          !!hint || !!props.required,
          props['aria-describedby'],
        )}
      >
        {placeholder !== null && (
          <option value="" disabled={props.required}>
            {placeholder}
          </option>
        )}
        {children}
      </select>
    </FieldFrame>
  );
}
export function Textarea({
  label,
  hint,
  error,
  success,
  id: suppliedId,
  className = '',
  ...props
}: TextareaProps) {
  const generatedId = useId(),
    id = suppliedId ?? generatedId;
  return (
    <FieldFrame
      {...{ id, label, hint, error, success }}
      kind="input"
      disabled={props.disabled}
      required={props.required}
    >
      <textarea
        {...props}
        id={id}
        className={`fr-input ${className}`}
        aria-labelledby={`${id}-label`}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={descriptions(
          id,
          !!hint || !!props.required,
          props['aria-describedby'],
        )}
      />
    </FieldFrame>
  );
}
