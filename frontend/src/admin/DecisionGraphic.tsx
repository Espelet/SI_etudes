/** Shared decision graphics: proportional segments or comparable bars, with native drilldowns. */
import { Box, Button, Stack, Typography } from '@mui/material';
const colors = [
  '#000091',
  '#755348',
  '#18753c',
  '#b34000',
  '#ce0500',
  '#666666',
];
export function DecisionGraphic({
  title,
  items,
  unit,
  ring = false,
}: {
  title: string;
  unit: string;
  ring?: boolean;
  items: { label: string; value: number; onClick?: () => void }[];
}) {
  const total = items.reduce((n, i) => n + i.value, 0);
  let cursor = 0;
  const gradient = items
    .map((item, i) => {
      const from = cursor;
      cursor += total ? (item.value / total) * 100 : 0;
      return `${colors[i % colors.length]} ${from}% ${cursor}%`;
    })
    .join(',');
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Box component="figure" sx={{ m: 0 }}>
      <Typography component="figcaption" variant="subtitle1">
        {title}
      </Typography>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        gap={2}
        alignItems="center"
      >
        {ring && (
          <Box
            aria-hidden
            sx={{
              width: 180,
              height: 180,
              flexShrink: 0,
              borderRadius: '50%',
              background: total ? `conic-gradient(${gradient})` : '#eee',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Box
              sx={{
                width: 120,
                height: 120,
                borderRadius: '50%',
                bgcolor: 'background.paper',
                display: 'grid',
                placeItems: 'center',
                textAlign: 'center',
              }}
            >
              <strong>
                {total.toLocaleString('fr-FR')}
                <br />
                {unit}
              </strong>
            </Box>
          </Box>
        )}
        <Stack gap={1} sx={{ width: '100%', minWidth: 0 }}>
          {items.map((item, i) => (
            <Button
              key={item.label}
              onClick={item.onClick}
              disabled={!item.onClick}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(110px, 1fr) 2fr auto',
                gap: 1,
                textAlign: 'left',
                color: 'text.primary',
                textTransform: 'none',
              }}
            >
              <span>
                {item.label}
                {ring && (
                  <small style={{ display: 'block' }}>
                    {item.value} étude(s)
                  </small>
                )}
              </span>
              <Box
                aria-hidden
                sx={{
                  bgcolor: '#eee',
                  height: 14,
                  borderRadius: 1,
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    width: `${(item.value / max) * 100}%`,
                    height: '100%',
                    bgcolor: colors[i % colors.length],
                  }}
                />
              </Box>
              <strong>
                {ring
                  ? total
                    ? `${((item.value / total) * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
                    : '—'
                  : `${item.value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${unit}`}
              </strong>
            </Button>
          ))}
        </Stack>
      </Stack>
    </Box>
  );
}
