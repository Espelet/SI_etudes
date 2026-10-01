/**
 * Present study facts and workload graphics without recalculating authoritative
 * lifecycle rules.
 */
import { StudyPlanningHistory } from './StudyPlanningHistory';
import { Alert, Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { formatHours } from './formatHours';

export function StudyOverview({
  study,
  labels = {},
  skills = [],
  external = false,
}: {
  external?: boolean;
  study: Record<string, unknown>;
  labels?: Record<string, string | undefined>;
  skills?: { id: string; label: string }[];
}) {
  const value = (key: string) =>
    labels[key] ||
    (study[key] === null || study[key] === undefined || study[key] === ''
      ? 'Non renseigné'
      : String(study[key]));
  const amount = (key: string) =>
    study[key] === null || study[key] === undefined ? null : Number(study[key]);
  const planned = amount('planned_hours'),
    consumed = amount('consumed_hours'),
    remaining = amount('remaining_hours');
  const scale = Math.max(
    1,
    planned ?? 0,
    Math.max(0, consumed ?? 0) + Math.max(0, remaining ?? 0),
  );
  const required = (study.required_skill_ids ?? []) as string[];
  const shares = (study.skill_distribution ?? []) as {
    skill_id: string;
    percentage: string;
  }[];
  const date = (key: string) =>
    typeof study[key] === 'string'
      ? new Date(
          String(study[key]).slice(0, 10) + 'T12:00:00',
        ).toLocaleDateString('fr-FR')
      : external && key === 'communicated_end_date'
        ? 'Non communiquée'
        : 'Non renseignée';
  const group = (title: string, fields: Record<string, string>) => (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography component="h3" variant="h6" gutterBottom>
        {title}
      </Typography>
      <Box
        component="dl"
        sx={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
          gap: 2,
          m: 0,
        }}
      >
        {Object.entries(fields).map(([key, label]) => (
          <Box key={key}>
            <Typography component="dt" variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
              {value(key)}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
  return (
    <Stack gap={2}>
      {!external && study.status_code === 'BLOQUEE' && (
        <Alert severity="warning">Blocage : {value('block_reason')}</Alert>
      )}
      <Typography variant="overline">{value('reference')}</Typography>
      <Typography component="h2" variant="h5" sx={{ overflowWrap: 'anywhere' }}>
        {value('title')}
      </Typography>
      <Stack direction="row" gap={1} flexWrap="wrap">
        {!external && Boolean(study.workflow_stage) && (
          <Chip
            color="warning"
            label={
              study.workflow_stage === 'section'
                ? 'Validation chef de section attendue'
                : 'Validation pilote local attendue'
            }
          />
        )}
        {['status', 'priority', 'nature'].map((key) => (
          <Chip
            key={key}
            label={`${{ status: 'Statut', priority: 'Priorité', nature: 'Nature' }[key]} : ${value(key)}`}
          />
        ))}
      </Stack>
      <Box className="si-study-grid">
        <Box className="si-study-primary">
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography component="h3" variant="h6" gutterBottom>
              Calendrier
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2}>
              {Object.entries(
                external
                  ? {
                      created_at: 'Dépôt',
                      requested_end_date: 'Fin souhaitée',
                      communicated_end_date: 'Échéance communiquée',
                    }
                  : {
                      start_date: 'Début',
                      requested_end_date: 'Fin souhaitée',
                      planned_end_date: 'Fin planifiée',
                    },
              ).map(([key, label]) => (
                <Box
                  key={key}
                  sx={{
                    flex: 1,
                    borderTop: '3px solid',
                    borderColor:
                      key === 'planned_end_date' ||
                      key === 'communicated_end_date'
                        ? 'secondary.main'
                        : 'primary.main',
                    pt: 1,
                  }}
                >
                  <Typography variant="caption">{label}</Typography>
                  <Typography>{date(key)}</Typography>
                </Box>
              ))}
            </Stack>
            {!external &&
              typeof study.planned_end_date === 'string' &&
              typeof study.requested_end_date === 'string' &&
              study.planned_end_date > study.requested_end_date && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  La fin planifiée dépasse la date souhaitée.
                </Alert>
              )}
          </Paper>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography component="h3" variant="h6" gutterBottom>
              Besoin et description
            </Typography>
            <Typography
              sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              {value('description')}
            </Typography>
          </Paper>
          {!external && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography component="h3" variant="h6" gutterBottom>
                Charge de travail
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(3, minmax(0, 1fr))',
                  },
                  gap: 2,
                }}
              >
                {(
                  [
                    ['Estimée', planned],
                    ['Consommée', consumed],
                    ['Reste à charge', remaining],
                  ] as const
                ).map(([label, n]) => (
                  <Box key={label}>
                    <Typography variant="caption">{label}</Typography>
                    <Typography variant="h6">
                      {n === null
                        ? 'Non estimée'
                        : `${formatHours(String(n))} h`}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Box
                aria-hidden
                sx={{
                  display: 'flex',
                  height: 18,
                  my: 2,
                  bgcolor: 'action.hover',
                  borderRadius: 1,
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    width: `${((consumed ?? 0) / scale) * 100}%`,
                    bgcolor: 'primary.main',
                  }}
                />
                <Box
                  sx={{
                    width: `${(Math.max(0, remaining ?? 0) / scale) * 100}%`,
                    bgcolor: 'secondary.light',
                  }}
                />
              </Box>
              <Typography variant="caption">
                Bleu : consommé · Violet : reste à charge. Ces heures ne
                mesurent pas l’avancement technique.
              </Typography>
              {planned !== null && consumed !== null && consumed > planned && (
                <Alert severity="warning">
                  Estimation dépassée de{' '}
                  {formatHours(String(consumed - planned))} h.
                </Alert>
              )}
              {planned === null && (
                <Alert severity="info">
                  Sans estimation : la projection de charge est incomplète.
                </Alert>
              )}
            </Paper>
          )}
        </Box>
        <Box className="si-study-secondary">
          {group(
            'Affectation et véhicule',
            external
              ? { park: 'Parc de véhicules' }
              : {
                  responsible: 'Responsable de projet',
                  site: 'Site',
                  section: 'Section',
                  park: 'Parc de véhicules',
                  park_priority: 'Priorité du parc',
                },
          )}
          {!external && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography component="h3" variant="h6" gutterBottom>
                Spécialités et ventilation du reste à charge
              </Typography>
              {!required.length && (
                <Typography>Aucune spécialité renseignée.</Typography>
              )}
              {required.map((id, index) => {
                const share = shares.find((s) => s.skill_id === id);
                return (
                  <Box key={id} sx={{ mb: 2 }}>
                    <Typography>
                      {skills.find((s) => s.id === id)?.label ??
                        'Spécialité non résolue'}{' '}
                      · {share ? `${share.percentage} %` : 'Non ventilée'}
                      {share && remaining !== null
                        ? ` · ${formatHours(String((remaining * Number(share.percentage)) / 100))} h`
                        : ''}
                    </Typography>
                    {share && (
                      <Box
                        aria-hidden
                        sx={{ height: 10, bgcolor: 'action.hover', mt: 1 }}
                      >
                        <Box
                          sx={{
                            height: '100%',
                            width: `${share.percentage}%`,
                            bgcolor:
                              index % 2 ? 'secondary.main' : 'primary.main',
                          }}
                        />
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Paper>
          )}
          {group(
            'Interlocuteurs et financement',
            external
              ? {
                  beneficiary: 'Bénéficiaire',
                  technical_contact: 'Correspondant technique',
                  budget_code: 'Code budget',
                }
              : {
                  client: 'Client',
                  beneficiary: 'Bénéficiaire',
                  prescriber: 'Prescripteur',
                  technical_contact: 'Correspondant technique',
                  budget_code: 'Code budget',
                },
          )}
        </Box>
      </Box>
      {!external && typeof study.id === 'string' && (
        <StudyPlanningHistory id={study.id} />
      )}
      {!external && (study.created_at || study.updated_at) ? (
        <Typography variant="caption">
          Création : {date('created_at')} · Dernière modification :{' '}
          {date('updated_at')}
        </Typography>
      ) : null}
      {!external && study.projected_hours !== undefined && (
        <Typography variant="body2">
          Projection sur la période : {value('projected_hours')} h ·{' '}
          {date('projection_start')} → {date('projection_end')}
        </Typography>
      )}
      {external && (
        <>
          {['A_REPLANIFIER', 'A_PLANIFIER', 'BLOQUEE'].includes(
            String(study.status_code),
          ) &&
            !!study.communicated_end_date && (
              <Alert severity="info">
                Dernière échéance validée ; le suivi de l’étude est en réexamen.
              </Alert>
            )}
          <Typography variant="h6">Communications</Typography>
          {!(
            study.messages as
              { comment: string; published_at: string }[] | undefined
          )?.length && <Typography>Aucun commentaire communiqué.</Typography>}
          {(
            study.messages as
              { comment: string; published_at: string }[] | undefined
          )?.map((m, i) => (
            <Paper key={i} variant="outlined" sx={{ p: 2 }}>
              <Typography variant="caption">
                {new Date(m.published_at).toLocaleDateString('fr-FR')}
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                {m.comment}
              </Typography>
            </Paper>
          ))}
        </>
      )}
    </Stack>
  );
}
