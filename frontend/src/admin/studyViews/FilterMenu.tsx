/** Column-header popup coordinating filter selection and multi-column sort controls. */
import { Button } from '../../design-system/components';
import { useId, useState, type ReactNode } from 'react';
import { Box, Popover, Stack, Typography } from '@mui/material';
export function FilterMenu({
  label,
  active,
  children,
  indicator,
}: {
  label: string;
  active?: boolean;
  children: ReactNode;
  indicator?: string;
}) {
  const panelId = useId();
  const descriptionId = `${panelId}-description`;
  const description = [
    active && 'Filtre actif',
    indicator &&
      `Tri ${indicator.startsWith('↓') ? 'décroissant' : 'croissant'}, priorité ${indicator.split(' ').at(-1)}`,
  ]
    .filter(Boolean)
    .join('. ');
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        size="sm"
        priority={active ? 'secondary' : 'tertiary-no-outline'}
        aria-label={`Filtrer ${label}`}
        aria-expanded={!!anchor}
        aria-controls={anchor ? panelId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        aria-haspopup="dialog"
        onClick={(e) => setAnchor(e.currentTarget)}
        className="si-filter-trigger"
      >
        {label} {indicator} ▾
      </Button>
      {description && (
        <span id={descriptionId} className="fr-sr-only">
          {description}
        </span>
      )}
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box
          role="dialog"
          id={panelId}
          aria-label={`Filtre ${label}`}
          sx={{ p: 2, width: { xs: 290, sm: 340 }, maxWidth: '90vw' }}
        >
          <Stack gap={2}>
            <Typography variant="subtitle1">{label}</Typography>
            {children}
            <Button onClick={() => setAnchor(null)}>Fermer le filtre</Button>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}
