/**
 * Interactive DSFR selection/filter tags, distinct from non-interactive status badges.
 */
export type TagProps = { label: string; small?: boolean } & (
  | { kind?: 'label'; selected?: never; onSelect?: never; onRemove?: never }
  | {
      kind: 'selectable';
      selected: boolean;
      onSelect: () => void;
      onRemove?: never;
    }
  | {
      kind: 'removable';
      onRemove: () => void;
      selected?: never;
      onSelect?: never;
    }
);
export function Tag(props: TagProps) {
  const className = `fr-tag${props.small ? ' fr-tag--sm' : ''}`;
  if (props.kind === 'removable')
    return (
      <button
        type="button"
        className={`${className} fr-tag--dismiss`}
        aria-label={`Retirer le filtre : ${props.label}`}
        onClick={props.onRemove}
      >
        {props.label}
      </button>
    );
  if (props.kind === 'selectable')
    return (
      <button
        type="button"
        className={className}
        aria-pressed={props.selected}
        onClick={props.onSelect}
      >
        {props.label}
      </button>
    );
  return <span className={className}>{props.label}</span>;
}
