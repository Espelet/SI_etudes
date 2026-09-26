import { useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { StudyList } from '../StudyList';
import {
  defaultReviewOrder,
  matchesReviewMetric,
  reviewMetrics,
  reviewTableRows,
  type ClientReview,
  type ExternalStudy,
  type ReviewMetric,
} from '../superClientReviewData';
import { ReviewStudyPanel } from './ReviewStudyPanel';
import { ReviewPrint } from './ReviewPrint';

export function SuperClientReview({
  review,
  onClose,
  onEditSelection,
}: {
  review: ClientReview;
  onClose: () => void;
  onEditSelection: () => void;
}) {
  const [metric, setMetric] = useState<ReviewMetric | null>(null);
  const [detail, setDetail] = useState<ExternalStudy | null>(null);
  const all = defaultReviewOrder(review.items);
  const [visibleIds, setVisibleIds] = useState<string[]>(() =>
    all.map((s) => s.id),
  );
  const [scope, setScope] = useState<'all' | 'filtered'>('all');
  const [grouped, setGrouped] = useState(false),
    [annexes, setAnnexes] = useState(false);
  const filtered = metric
    ? all.filter((s) => matchesReviewMetric(s, metric))
    : all;
  const byId = new Map(review.items.map((s) => [s.id, s]));
  const visible = visibleIds.flatMap((id) => {
    const study = byId.get(id);
    return study ? [study] : [];
  });
  const printItems = scope === 'all' ? all : visible;
  const organisms = new Set(review.items.map((s) => s.organization_id)).size;
  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth={false}
      fullWidth
      className="client-review-modal"
      aria-labelledby="client-review-title"
      slotProps={{ paper: { sx: { width: '98vw', maxHeight: '95vh' } } }}
    >
      <DialogTitle id="client-review-heading" className="review-screen">
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          gap={2}
        >
          <Box>
            <Typography component="span" variant="overline">
              Besoins et engagements clients
            </Typography>
            <Typography id="client-review-title" component="div" variant="h5">
              Revue des études clients
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Situation à la date de génération :{' '}
              {new Date(review.generated_at).toLocaleString('fr-FR')}
            </Typography>
          </Box>
          <Stack direction="row" gap={1} alignItems="center">
            <Button onClick={onEditSelection}>Modifier la sélection</Button>
            <Button onClick={onClose}>Fermer la revue</Button>
          </Stack>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack className="review-screen" gap={2} sx={{ pt: 1 }}>
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Chip label={`${review.items.length} études sélectionnées`} />
            <Chip
              variant="outlined"
              label={`${organisms} organismes représentés`}
            />
            <Chip variant="outlined" label="Suivi externe · lecture seule" />
          </Stack>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: '1fr 1fr',
                lg: 'repeat(4, 1fr)',
              },
              gap: 2,
            }}
          >
            {reviewMetrics.map((item) => {
              const count = review.items.filter((s) =>
                matchesReviewMetric(s, item.id),
              ).length;
              return (
                <Paper
                  key={item.id}
                  variant="outlined"
                  sx={{
                    borderColor:
                      metric === item.id ? 'primary.main' : 'divider',
                    bgcolor:
                      metric === item.id
                        ? 'action.selected'
                        : 'background.paper',
                  }}
                >
                  <ButtonBase
                    aria-label={`${item.label} : ${count}`}
                    aria-pressed={metric === item.id}
                    onClick={() =>
                      setMetric((current) =>
                        current === item.id ? null : item.id,
                      )
                    }
                    sx={{
                      display: 'block',
                      width: '100%',
                      p: 2,
                      textAlign: 'left',
                      borderRadius: 1,
                    }}
                  >
                    <Typography
                      variant="h4"
                      color={count ? 'warning.main' : 'text.secondary'}
                    >
                      {count}
                    </Typography>
                    <Typography variant="body2">{item.label}</Typography>
                  </ButtonBase>
                </Paper>
              );
            })}
          </Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            gap={2}
          >
            <Typography variant="caption" color="text.secondary">
              Compteurs sur toute la sélection. Une étude peut relever de
              plusieurs indicateurs ; leurs nombres ne s’additionnent pas.
            </Typography>
            {metric && (
              <Button onClick={() => setMetric(null)}>
                Toutes les études de la sélection
              </Button>
            )}
          </Stack>
          {metric && (
            <Chip
              sx={{ alignSelf: 'flex-start' }}
              color="primary"
              variant="outlined"
              label={`Indicateur : ${reviewMetrics.find((m) => m.id === metric)!.label}`}
              onDelete={() => setMetric(null)}
            />
          )}
          <Typography variant="body2" color="text.secondary">
            Ordre initial : études nécessitant une attention, puis échéances les
            plus proches. Sans engagement communiqué, la date souhaitée sert au
            classement. Les filtres du tableau se cumulent avec l’indicateur
            choisi.
          </Typography>
          <StudyList
            external
            profile="review"
            name="Études de la revue"
            rows={reviewTableRows(filtered)}
            onVisibleIds={setVisibleIds}
            onSelect={(id) => setDetail(byId.get(id) ?? null)}
          />
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Impression de la revue
            </Typography>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              alignItems={{ xs: 'stretch', md: 'center' }}
              gap={2}
            >
              <TextField
                select
                size="small"
                label="Périmètre imprimé"
                value={scope}
                onChange={(event) =>
                  setScope(event.target.value as 'all' | 'filtered')
                }
                sx={{ minWidth: 280 }}
              >
                <MenuItem value="all">
                  Toute la sélection ({all.length})
                </MenuItem>
                <MenuItem value="filtered">
                  Vue filtrée ({visible.length})
                </MenuItem>
              </TextField>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={grouped}
                    onChange={(_, value) => setGrouped(value)}
                  />
                }
                label="Regrouper par organisme"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={annexes}
                    onChange={(_, value) => setAnnexes(value)}
                  />
                }
                label="Joindre les fiches détaillées en annexe"
              />
              <Button
                variant="contained"
                disabled={!printItems.length}
                onClick={() => window.print()}
              >
                Imprimer / PDF
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              {printItems.length} étude(s) seront imprimées, sur toutes les
              pages du tableau. Synthèse en première page, en-têtes répétés et
              pagination. Le dialogue d’impression permet aussi d’enregistrer un
              PDF.
            </Typography>
            <Typography variant="caption" color="text.secondary">
              La sélection complète utilise l’ordre initial ; la vue filtrée
              conserve vos tris. Le regroupement par organisme conserve cet
              ordre à l’intérieur de chaque groupe.
            </Typography>
          </Paper>
        </Stack>
        <ReviewPrint
          items={printItems}
          generatedAt={review.generated_at}
          scope={scope === 'all' ? 'Toute la sélection' : 'Vue filtrée'}
          grouped={grouped}
          annexes={annexes}
        />
        <ReviewStudyPanel
          study={detail}
          generatedAt={review.generated_at}
          onClose={() => setDetail(null)}
        />
      </DialogContent>
    </Dialog>
  );
}
