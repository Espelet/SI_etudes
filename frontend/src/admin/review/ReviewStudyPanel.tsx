import {
  Alert,
  Box,
  Button,
  Chip,
  Drawer,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { displayDate } from '../project/types';
import {
  deadlineGap,
  gapLabel,
  publishedMessages,
  type ExternalStudy,
} from '../superClientReviewData';

export function ReviewStudyPanel({
  study,
  generatedAt,
  onClose,
}: {
  study: ExternalStudy | null;
  generatedAt: string;
  onClose: () => void;
}) {
  return (
    <Drawer
      anchor="right"
      open={!!study}
      onClose={onClose}
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-label': 'Fiche de revue',
          sx: { width: { xs: '96vw', md: 720 }, p: 3 },
        },
      }}
    >
      {study && (
        <Stack gap={3}>
          <Button onClick={onClose} sx={{ alignSelf: 'flex-start' }}>
            Revenir à la revue
          </Button>
          <Box>
            <Typography variant="overline">
              {study.organization} · {study.reference}
            </Typography>
            <Typography variant="h5">{study.title}</Typography>
            <Typography variant="caption">
              Situation au {new Date(generatedAt).toLocaleString('fr-FR')}
            </Typography>
          </Box>
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Chip
              label={study.status}
              color={
                ['BLOQUEE', 'A_REPLANIFIER'].includes(study.status_code)
                  ? 'warning'
                  : 'default'
              }
            />
            <Chip variant="outlined" label={study.priority} />
            <Chip variant="outlined" label={study.vehicle_park} />
            <Chip variant="outlined" label={study.nature ?? 'À qualifier'} />
          </Stack>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6">Besoin et engagement</Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr auto 1fr' },
                gap: 2,
                alignItems: 'center',
                my: 2,
              }}
            >
              <Box>
                <Typography variant="caption">Date souhaitée</Typography>
                <Typography variant="h6">
                  {displayDate(study.requested_end_date)}
                </Typography>
              </Box>
              <Typography
                aria-hidden
                sx={{ display: { xs: 'none', sm: 'block' } }}
              >
                →
              </Typography>
              <Box>
                <Typography variant="caption">Échéance communiquée</Typography>
                <Typography variant="h6">
                  {study.communicated_end_date
                    ? displayDate(study.communicated_end_date)
                    : 'Non communiquée'}
                </Typography>
              </Box>
            </Box>
            <Chip
              label={gapLabel(deadlineGap(study))}
              color={(deadlineGap(study) ?? 0) > 0 ? 'warning' : 'default'}
            />
            {(deadlineGap(study) ?? 0) < 0 && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Engagement {Math.abs(deadlineGap(study)!)} jours avant la date
                souhaitée.
              </Typography>
            )}
          </Paper>
          {study.alerts.length > 0 && (
            <Alert severity="warning">{study.alerts.join(' · ')}</Alert>
          )}
          <Box>
            <Typography variant="h6">Besoin exprimé</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>
              {study.description}
            </Typography>
          </Box>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1">
              Interlocuteurs et financement
            </Typography>
            <Typography>
              Contact client : {study.technical_contact || 'Non renseigné'}
            </Typography>
            <Typography>
              Bénéficiaire : {study.beneficiary || 'Non renseigné'}
            </Typography>
            <Typography>
              Code budgétaire : {study.budget_code || 'Non renseigné'}
            </Typography>
          </Paper>
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Communications publiées
            </Typography>
            {publishedMessages(study).map((message, index) => (
              <Box
                key={index}
                sx={{
                  borderLeft: 3,
                  borderColor: 'primary.light',
                  pl: 2,
                  pb: 3,
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  {new Date(message.published_at).toLocaleString('fr-FR')}
                </Typography>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                  {message.comment}
                </Typography>
              </Box>
            ))}
            {!study.messages.length && (
              <Typography color="text.secondary">
                Aucun commentaire communiqué.
              </Typography>
            )}
          </Box>
        </Stack>
      )}
    </Drawer>
  );
}
