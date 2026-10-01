/** Display applied study filters and their individual reset actions. */
import { Button, Chip, Stack } from '@mui/material';

export function ActiveFilters({
  values,
  label,
  remove,
  reset,
}: {
  values: Record<string, string>;
  label: (key: string, value: string) => string;
  remove: (key: string) => void;
  reset: () => void;
}) {
  const active = Object.entries(values).filter(
    ([key, value]) => value && key !== 'sort' && key !== 'descending',
  );
  return (
    <Stack
      direction="row"
      gap={1}
      flexWrap="wrap"
      alignItems="center"
      aria-label="Filtres actifs"
    >
      {active.map(([key, value]) => (
        <Chip
          key={key}
          label={label(key, value)}
          onDelete={() => remove(key)}
        />
      ))}
      <Button disabled={!Object.keys(values).length} onClick={reset}>
        Réinitialiser les filtres et le tri
      </Button>
    </Stack>
  );
}
