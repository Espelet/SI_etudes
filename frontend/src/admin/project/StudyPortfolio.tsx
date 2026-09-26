import { StudyOverview } from '../StudyOverview';
import { StudyReviewWorkflow } from '../StudyReviewWorkflow';
import { StudyList } from '../StudyList';
import { useState } from 'react';
import { Alert, Button, Drawer, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { allReferences, useApi } from '../api';
import { type Study } from './types';

export function StudyPortfolio({
  studies,
  onPoint,
}: {
  studies: Study[];
  onPoint: (id: string) => void;
}) {
  const api = useApi();
  const [selected, setSelected] = useState<Study | null>(null);
  const detail = useQuery({
    queryKey: ['study-detail', selected?.id],
    queryFn: () => api<Record<string, unknown>>(`/studies/${selected?.id}`),
    enabled: Boolean(selected),
  });
  const skills = useQuery({
    queryKey: ['project-skills'],
    queryFn: () => allReferences(api, 'skills'),
    enabled: Boolean(selected),
  });
  return (
    <Stack gap={2}>
      <Typography variant="h6">Mon portefeuille d’études</Typography>
      {studies.length === 0 && (
        <Alert severity="info">
          Aucune étude affectée à votre identité. Le changement de rôle conserve
          votre identité et vos affectations.
        </Alert>
      )}
      <StudyList
        skills={skills.data ?? []}
        profile="project"
        name="Mes études"
        rows={studies.map((s) => ({
          ...s,
          park: s.vehicle_park,
          replanning: s.requires_replanning,
        }))}
        onSelect={(id) => setSelected(studies.find((s) => s.id === id) ?? null)}
        onPoint={onPoint}
      />
      <Drawer
        anchor="right"
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        <Stack
          gap={2}
          sx={{
            p: 3,
            width: { xs: '90vw', sm: 780 },
            maxWidth: '100vw',
            boxSizing: 'border-box',
          }}
          role="region"
          aria-label="Fiche étude"
        >
          <Button onClick={() => setSelected(null)}>Fermer la fiche</Button>
          <Typography variant="h6">
            {selected?.reference} — {selected?.title}
          </Typography>
          {detail.isPending && <Typography>Chargement de la fiche…</Typography>}
          {detail.error && (
            <Alert severity="error">{detail.error.message}</Alert>
          )}
          {detail.data && (
            <>
              {selected && (
                <StudyReviewWorkflow key={selected.id} id={selected.id} />
              )}
              <StudyOverview
                study={{ ...selected, ...detail.data }}
                labels={{ park: selected?.vehicle_park }}
                skills={skills.data ?? []}
              />
              {skills.error && (
                <Alert severity="error">{skills.error.message}</Alert>
              )}
              <Button
                variant="contained"
                onClick={() => {
                  if (selected) onPoint(selected.id);
                  setSelected(null);
                }}
              >
                Pointer cette étude
              </Button>
            </>
          )}
        </Stack>
      </Drawer>
    </Stack>
  );
}
