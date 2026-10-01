/** Review weekly RP time entries within the local reviewer’s authorized scope. */
import { useState } from 'react';
import {
  Alert,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
interface Review {
  user_id: string;
  name: string;
  week: string;
  end_date: string;
  total: string;
  status: 'pending' | 'reviewed' | 'changed';
  revision: string;
  reviewed_at: string | null;
  comment: string;
  can_review: boolean;
  daily: Record<string, string>;
  entries: { id: string; entry_date: string; hours: string; label: string }[];
}
const labels = {
  pending: 'À contrôler',
  reviewed: 'Contrôlée',
  changed: 'À recontrôler',
};
function ReviewCard({
  row,
  refresh,
}: {
  row: Review;
  refresh: () => Promise<void>;
}) {
  const api = useApi();
  const [comment, setComment] = useState('');
  const confirm = useMutation({
    mutationFn: () =>
      api(`/planning/weekly-reviews/${row.user_id}/${row.week}`, {
        method: 'POST',
        body: JSON.stringify({ revision: row.revision, comment }),
      }),
    onSuccess: refresh,
  });
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={2}>
        <Typography variant="h6">
          {row.name} — {labels[row.status]}
        </Typography>
        <Typography>Total hebdomadaire : {row.total} h</Typography>
        <Typography>
          {Object.entries(row.daily)
            .map(([day, hours]) => `${day} : ${hours} h`)
            .join(' · ')}
        </Typography>
        <details>
          <summary>Détail des pointages de {row.name}</summary>
          {row.entries.length === 0 ? (
            <Typography>Aucun pointage cette semaine.</Typography>
          ) : (
            row.entries.map((e) => (
              <Typography key={e.id}>
                {e.entry_date} — {e.label} : {e.hours} h
              </Typography>
            ))
          )}
        </details>
        {row.reviewed_at && (
          <Typography>
            Dernier contrôle :{' '}
            {new Date(row.reviewed_at).toLocaleString('fr-FR')}. {row.comment}
          </Typography>
        )}
        {row.status === 'changed' && (
          <Alert severity="warning">
            Les pointages ont changé depuis le dernier contrôle.
          </Alert>
        )}
        {confirm.error && (
          <Alert severity="error">{confirm.error.message}</Alert>
        )}
        {row.status !== 'reviewed' && (
          <>
            <TextField
              label={`Observation pour ${row.name}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            <Button
              disabled={!row.can_review || confirm.isPending}
              onClick={() => confirm.mutate()}
            >
              Confirmer le contrôle de {row.name}
            </Button>
          </>
        )}
      </Stack>
    </Paper>
  );
}
export function WeeklyReviewWorkspace() {
  const api = useApi(),
    cache = useQueryClient();
  const [week, setWeek] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const data = useQuery({
    queryKey: ['weekly-reviews', week],
    refetchOnWindowFocus: false,
    queryFn: () => api<Review[]>(`/planning/weekly-reviews?week=${week}`),
    enabled: Boolean(week),
  });
  return (
    <Stack gap={3}>
      <Typography variant="h5">Contrôle hebdomadaire des pointages</Typography>
      <Typography>
        Chaque semaine, contrôler les pointages des RP pour la semaine
        précédente, du lundi au dimanche. Une correction ultérieure nécessite un
        nouveau contrôle.
      </Typography>
      <TextField
        type="date"
        label="Lundi de la semaine à contrôler"
        value={week}
        onChange={(e) => setWeek(e.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <Button onClick={() => void data.refetch()} disabled={data.isFetching}>
        Recharger les pointages
      </Button>
      {data.error && <Alert severity="error">{data.error.message}</Alert>}
      {data.data?.some((r) => !r.can_review) && (
        <Alert severity="info">
          La semaine doit être terminée pour confirmer le contrôle.
        </Alert>
      )}
      {data.data && (
        <Typography>
          {data.data.filter((r) => r.status !== 'reviewed').length}{' '}
          responsable(s) à contrôler.
        </Typography>
      )}
      {data.data?.map((row) => (
        <ReviewCard
          key={`${week}-${row.user_id}-${row.revision}`}
          row={row}
          refresh={async () => {
            await cache.invalidateQueries({ queryKey: ['weekly-reviews'] });
            await cache.invalidateQueries({ queryKey: ['audit'] });
          }}
        />
      ))}
    </Stack>
  );
}
