/**
 * Expose the server-provided proposal/review actions and their contextual confirmation
 * fields.
 */
import { useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from './api';
import { StudyPlanning } from './StudyWorkflow';

type Event = {
  previous_site_label?: string;
  site_label?: string;
  previous_site?: string;
  site?: string;
  id: string;
  kind: string;
  stage: string;
  comment: string;
  client_comment?: string;
  hours?: string;
  end?: string;
  index?: number;
  at: string;
  decisions?: {
    actor: string;
    action: string;
    stage: string;
    comment: string;
    client_comment?: string;
    at: string;
  }[];
};
type State = {
  actions: string[];
  index: string;
  history: Event[];
  pending: Event | null;
  study: {
    status: string;
    planned_hours: string | null;
    planned_end_date: string | null;
    start_date: string;
    planning_index: string;
  };
};
const names: Record<string, string> = {
  plan: 'Planification',
  block: 'Blocage',
  unblock: 'Levée de blocage',
  complete: 'Clôture',
  replan: 'Replanification',
  transfer: 'Changement de site',
  legacy: 'Plan historique',
};
const stages: Record<string, string> = {
  section: 'Validation chef de section attendue',
  local: 'Validation pilote local attendue',
  approved: 'Validé',
  rejected: 'Refusé',
  imported: 'Plan antérieur conservé',
};
export function StudyReviewWorkflow({
  id,
  transferOnly = false,
}: {
  id: string;
  transferOnly?: boolean;
}) {
  const [transferOpen, setTransferOpen] = useState(false);
  const api = useApi(),
    cache = useQueryClient();
  const [planningOpen, setPlanningOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [comment, setComment] = useState(''),
    [site, setSite] = useState(''),
    [confirm, setConfirm] = useState<string | null>(null);
  const state = useQuery({
    queryKey: ['study-workflow', id],
    queryFn: () => api<State>(`/studies/${id}/workflow`),
  });
  const sites = useQuery({
    queryKey: ['workflow-sites'],
    enabled:
      transferOnly &&
      transferOpen &&
      (state.data?.actions.includes('transfer') ?? false),
    queryFn: () =>
      api<{ sites: { id: string; label: string }[] }>(
        '/studies/creation-options',
      ),
  });
  const save = useMutation({
    mutationFn: (action: string) =>
      api(`/studies/${id}/workflow`, {
        method: 'PUT',
        body: JSON.stringify({
          action,
          comment: action === 'block' ? blockReason : comment,
          site_id: site || null,
          request_id: state.data?.pending?.id ?? null,
        }),
      }),
    onSuccess: async () => {
      setConfirm(null);
      setTransferOpen(false);
      setSite('');
      setComment('');
      setBlockOpen(false);
      setBlockReason('');
      await cache.invalidateQueries();
    },
  });
  if (state.error) return <Alert severity="error">{state.error.message}</Alert>;
  if (!state.data)
    return <Typography>Chargement du circuit de validation…</Typography>;
  const data = state.data;
  if (transferOnly)
    return data.actions.includes('transfer') ? (
      <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
        <Stack gap={2}>
          <Button variant="outlined" onClick={() => setTransferOpen(true)}>
            Affecter à un autre site
          </Button>
          {transferOpen && (
            <>
              <TextField
                select
                label="Nouveau site"
                value={site}
                onChange={(e) => setSite(e.target.value)}
              >
                {sites.data?.sites.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
              <Alert severity="warning">
                L’étude passera à « À planifier ». La section, le RP et le plan
                courant seront retirés ; l’historique sera conservé.
              </Alert>
              <Button
                disabled={!site || save.isPending}
                onClick={() => save.mutate('transfer')}
              >
                Confirmer le changement de site
              </Button>
              <Button
                disabled={save.isPending}
                onClick={() => setTransferOpen(false)}
              >
                Annuler
              </Button>
              {sites.error && (
                <Alert severity="error">{sites.error.message}</Alert>
              )}
            </>
          )}
          {save.error && <Alert severity="error">{save.error.message}</Alert>}
        </Stack>
      </Paper>
    ) : null;

  return (
    <Paper variant="outlined" sx={{ p: 2, my: 2 }}>
      <Stack gap={2}>
        <Typography variant="h6">Actions et validations</Typography>
        <Chip label={data.study.status} sx={{ alignSelf: 'start' }} />
        {data.pending && (
          <Alert severity="info">
            <strong>
              {names[data.pending.kind]} — {stages[data.pending.stage]}
            </strong>
            <Typography>{data.pending.comment}</Typography>
            {data.pending.kind === 'plan' && (
              <Alert severity="info">
                Après validation finale du pilote local, l’échéance sera
                communiquée au Client si l’étude est rattachée à son organisme.
                {data.pending.client_comment && (
                  <Typography>
                    Commentaire destiné au Client :{' '}
                    {data.pending.client_comment}
                  </Typography>
                )}
              </Alert>
            )}
            {data.pending.hours && (
              <Typography>
                {data.pending.hours} h · Fin proposée : {data.pending.end}
              </Typography>
            )}
          </Alert>
        )}
        {data.actions.includes('plan') &&
          (planningOpen ||
            ['À replanifier', 'À planifier'].includes(data.study.status)) && (
            <StudyPlanning
              key={data.history.length}
              id={id}
              hours={data.study.planned_hours}
              end={data.study.planned_end_date}
              start={data.study.start_date}
            />
          )}
        {data.actions.some((action) =>
          ['approve', 'reject', 'unblock'].includes(action),
        ) && (
          <TextField
            multiline
            minRows={2}
            label="Commentaire de la demande ou de la décision"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        )}
        <Stack direction="row" gap={1} flexWrap="wrap">
          {data.actions.includes('plan') &&
            !planningOpen &&
            data.study.status === 'En cours' && (
              <Button variant="outlined" onClick={() => setPlanningOpen(true)}>
                Demander une replanification
              </Button>
            )}
          {data.actions.includes('block') && (
            <Button
              variant="outlined"
              disabled={save.isPending}
              onClick={() => setBlockOpen(true)}
            >
              Signaler un blocage
            </Button>
          )}

          {[
            ['unblock', 'Proposer la levée du blocage'],
            ['complete', 'Proposer la clôture'],
            ['approve', 'Valider la proposition'],
            ['reject', 'Refuser la proposition'],
          ].map(
            ([action, label]) =>
              data.actions.includes(action) && (
                <Button
                  key={action}
                  variant="outlined"
                  disabled={
                    save.isPending ||
                    (['unblock', 'reject'].includes(action) && !comment.trim())
                  }
                  onClick={() => setConfirm(action)}
                >
                  {label}
                </Button>
              ),
          )}
        </Stack>
        {blockOpen && data.actions.includes('block') && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack gap={2}>
              <TextField
                autoFocus
                required
                multiline
                minRows={3}
                label="Justification du blocage"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                slotProps={{ htmlInput: { maxLength: 4000 } }}
              />
              <Typography variant="body2">
                La demande sera transmise au chef de section pour validation.
              </Typography>
              <Stack direction="row" gap={1}>
                <Button
                  variant="contained"
                  disabled={save.isPending || !blockReason.trim()}
                  onClick={() => save.mutate('block')}
                >
                  Confirmer la demande de blocage
                </Button>
                <Button
                  disabled={save.isPending}
                  onClick={() => setBlockOpen(false)}
                >
                  Annuler le signalement
                </Button>
              </Stack>
            </Stack>
          </Paper>
        )}
        {confirm && (
          <Alert severity="warning">
            {confirm === 'transfer'
              ? 'Passage à À planifier, retrait de la section, du RP et du plan courant. L’historique sera conservé.'
              : 'Confirmer cette demande ou décision ?'}
            <Button
              disabled={save.isPending}
              onClick={() => save.mutate(confirm)}
            >
              Confirmer
            </Button>
            <Button onClick={() => setConfirm(null)}>Annuler</Button>
          </Alert>
        )}
        {save.error && <Alert severity="error">{save.error.message}</Alert>}
        <section>
          <Typography component="h3" variant="h6" sx={{ my: 2 }}>
            Historique des propositions et décisions
          </Typography>
          <div>
            <Stack gap={1}>
              {data.history
                .slice()
                .reverse()
                .map((e) => (
                  <Paper key={e.id} variant="outlined" sx={{ p: 1 }}>
                    <Typography fontWeight={600}>
                      {names[e.kind] ?? e.kind} · {stages[e.stage] ?? e.stage}
                    </Typography>
                    {e.kind === 'transfer' && (
                      <Typography fontWeight={600}>
                        Changement de site :{' '}
                        {e.previous_site_label ?? e.previous_site} ==&gt;{' '}
                        {e.site_label ?? e.site}
                      </Typography>
                    )}
                    <Typography variant="body2">
                      {e.at} · {e.comment}
                    </Typography>
                    {e.hours && (
                      <Typography>
                        {e.hours} h · {e.end}
                      </Typography>
                    )}
                    {e.decisions?.map((d, i) => (
                      <Typography key={i} variant="body2">
                        {d.stage === 'section'
                          ? 'Chef de section'
                          : 'Pilote local'}{' '}
                        · {d.action === 'approve' ? 'Validation' : 'Refus'} ·{' '}
                        {d.at} · {d.comment}
                      </Typography>
                    ))}
                  </Paper>
                ))}
            </Stack>
          </div>
        </section>
      </Stack>
    </Paper>
  );
}
