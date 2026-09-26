import { useState, type ReactNode } from 'react';
import { Box, Button, Popover, Stack, Typography } from '@mui/material';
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
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        size="small"
        variant={active ? 'contained' : 'text'}
        aria-label={`Filtrer ${label}`}
        aria-expanded={!!anchor}
        aria-haspopup="dialog"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ minWidth: 0, whiteSpace: 'nowrap' }}
      >
        {label} {indicator} ▾
      </Button>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box
          role="dialog"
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
