/** Present planning indices, review history and documented site transfers. */
import { Alert, Chip, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useApi } from './api';

type Revision = {
  id: string;
  kind: string;
  stage: string;
  index?: number;
  comment: string;
  hours?: string;
  end?: string;
};
function revisionLabel(index: number) {
  let value = index + 1,
    label = '';
  while (value > 0) {
    value--;
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26);
  }
  return label;
}
export function StudyPlanningHistory({ id }: { id: string }) {
  const api = useApi();
  const query = useQuery({
    queryKey: ['study-workflow', id],
    queryFn: () =>
      api<{ index: string; history: Revision[] }>(`/studies/${id}/workflow`),
  });
  if (query.error) return <Alert severity="error">{query.error.message}</Alert>;
  if (!query.data) return null;
  const revisions = query.data.history
    .filter(
      (e) => e.kind === 'plan' && e.stage === 'approved' && (e.index ?? 0) > 0,
    )
    .slice()
    .reverse();
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={1}>
        <Typography variant="h6">Planification validée</Typography>
        <Chip
          sx={{ alignSelf: 'start' }}
          label={`Indice ${query.data.index}`}
        />
        {revisions.length ? (
          <section>
            <Typography component="h3" variant="h6" sx={{ my: 2 }}>
              Historique des replanifications ({revisions.length})
            </Typography>
            <div>
              <Stack gap={1}>
                {revisions.map((e) => (
                  <Paper key={e.id} variant="outlined" sx={{ p: 2 }}>
                    <Typography fontWeight={600}>
                      Indice {revisionLabel(e.index ?? 0)} · {e.hours} h · Fin :{' '}
                      {e.end}
                    </Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                      {e.comment}
                    </Typography>
                  </Paper>
                ))}
              </Stack>
            </div>
          </section>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Aucune replanification validée.
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}
