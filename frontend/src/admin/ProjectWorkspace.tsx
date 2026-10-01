/** Combine the RP portfolio, weekly time-entry grid and activity history. */
import { useEffect, useId, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import {
  Alert,
  Dialog,
  DialogTitle,
  DialogActions,
  Box,
  Button,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { allReferences, useApi } from './api';
import { WeeklyGrid } from './project/WeeklyGrid';
import { StudyPortfolio } from './project/StudyPortfolio';
import { ActivityHistory } from './project/ActivityHistory';
import {
  displayDate,
  localDate,
  monday,
  shift,
  type Study,
  type Week,
} from './project/types';

export function ProjectWorkspace() {
  const api = useApi();
  const tabsId = useId();
  const [tab, setTab] = useState(0),
    [week, setWeek] = useState(monday),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [generation, setGeneration] = useState(0);
  const blocker = useBlocker(dirty || busy);
  const [extra, setExtra] = useState<string[]>([]);
  const studies = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<Study[]>('/dashboard'),
  });
  const categories = useQuery({
    queryKey: ['activity-options'],
    queryFn: () => allReferences(api, 'activity-categories'),
  });
  const data = useQuery({
    queryKey: ['time-week', week],
    queryFn: () => api<Week>(`/time-week?week=${week}`),
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const discard = () =>
    !busy &&
    (!dirty ||
      window.confirm('Abandonner les modifications non enregistrées ?'));
  const changeWeek = (next: string) => {
    if (!next || next > localDate() || monday(next) === week || !discard())
      return;
    setDirty(false);
    setExtra([]);
    setWeek(monday(next));
  };
  return (
    <Stack gap={3}>
      <Dialog open={blocker.state === 'blocked'}>
        <DialogTitle>
          {busy
            ? 'Enregistrement en cours'
            : 'Quitter sans enregistrer les modifications ?'}
        </DialogTitle>
        <DialogActions>
          <Button onClick={() => blocker.reset?.()}>
            Rester sur le pointage
          </Button>
          <Button disabled={busy} onClick={() => blocker.proceed?.()}>
            Quitter sans enregistrer
          </Button>
        </DialogActions>
      </Dialog>
      <Typography variant="h5" component="h1">
        Mon espace Responsable de projet
      </Typography>
      <Tabs
        value={tab}
        onChange={(_, value: number) => {
          if (value === tab || !discard()) return;
          if (dirty) {
            setDirty(false);
            setGeneration((g) => g + 1);
          }
          setTab(value);
        }}
        aria-label="Espace Responsable de projet"
        variant="scrollable"
        allowScrollButtonsMobile
      >
        {['Mon pointage', 'Mes études', 'Mon activité'].map((label, i) => (
          <Tab
            key={label}
            disabled={busy}
            id={`${tabsId}-tab-${i}`}
            aria-controls={`${tabsId}-panel-${i}`}
            label={label}
          />
        ))}
      </Tabs>
      {studies.error && <Alert severity="error">{studies.error.message}</Alert>}
      {categories.error && (
        <Alert severity="error">{categories.error.message}</Alert>
      )}
      <Box
        role="tabpanel"
        id={`${tabsId}-panel-0`}
        tabIndex={0}
        aria-labelledby={`${tabsId}-tab-0`}
        hidden={tab !== 0}
      >
        <Stack gap={2}>
          <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
            <Button onClick={() => changeWeek(shift(week, -7))}>
              Semaine précédente
            </Button>
            <TextField
              label="Semaine contenant le"
              type="date"
              value={week}
              onChange={(e) => changeWeek(e.target.value)}
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { max: localDate() },
              }}
            />
            <Button
              disabled={shift(week, 7) > localDate()}
              onClick={() => changeWeek(shift(week, 7))}
            >
              Semaine suivante
            </Button>
            <Button onClick={() => changeWeek(monday())}>Cette semaine</Button>
            <Button
              disabled={data.isFetching}
              onClick={async () => {
                if (discard()) {
                  const result = await data.refetch();
                  if (result.isSuccess) {
                    setDirty(false);
                    setGeneration((g) => g + 1);
                  }
                }
              }}
            >
              Recharger la semaine
            </Button>
          </Stack>
          <Typography variant="h6">
            Semaine du {displayDate(week)} au {displayDate(shift(week, 4))}
          </Typography>
          {data.error && <Alert severity="error">{data.error.message}</Alert>}
          {(data.isPending || studies.isPending || categories.isPending) && (
            <Typography role="status">Chargement de la semaine…</Typography>
          )}
          {data.data && studies.data && categories.data && (
            <WeeklyGrid
              key={`${week}:${generation}`}
              initial={data.data}
              studies={studies.data}
              categories={categories.data}
              extra={extra}
              onDirty={setDirty}
              onBusy={setBusy}
            />
          )}
        </Stack>
      </Box>
      <Box
        role="tabpanel"
        id={`${tabsId}-panel-1`}
        tabIndex={0}
        aria-labelledby={`${tabsId}-tab-1`}
        hidden={tab !== 1}
      >
        {studies.data && (
          <StudyPortfolio
            studies={studies.data}
            onPoint={(id) => {
              setExtra((values) => [...new Set([...values, `study:${id}`])]);
              setTab(0);
            }}
          />
        )}
      </Box>
      <Box
        role="tabpanel"
        id={`${tabsId}-panel-2`}
        tabIndex={0}
        aria-labelledby={`${tabsId}-tab-2`}
        hidden={tab !== 2}
      >
        {tab === 2 && (
          <ActivityHistory
            studies={studies.data ?? []}
            categories={categories.data ?? []}
          />
        )}
      </Box>
    </Stack>
  );
}
