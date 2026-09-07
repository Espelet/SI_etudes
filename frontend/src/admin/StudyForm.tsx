import { useState } from 'react';
import {
  Alert,
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useApi } from './api';
import { blankDemand, useStudyOptions, studyNatures } from './studyFormData';
import type { Demand, StudyOptions } from './studyFormData';

export function DemandFields({
  value,
  onChange,
  options,
  simulation = false,
  planning = true,
}: {
  value: Demand;
  onChange: (value: Demand) => void;
  options: StudyOptions;
  simulation?: boolean;
  planning?: boolean;
}) {
  const set = (key: keyof Demand, next: string | string[]) =>
    onChange({ ...value, [key]: next });
  return (
    <>
      <TextField
        select
        required
        label="Site / bureau d’études"
        value={value.site_id}
        onChange={(e) => set('site_id', e.target.value)}
      >
        {options.sites.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        required
        label="Parc"
        value={value.vehicle_park_id}
        onChange={(e) =>
          onChange({
            ...value,
            vehicle_park_id: e.target.value,
            park_priority:
              options.parks.find((p) => p.id === e.target.value)?.priority ??
              '',
          })
        }
      >
        {options.parks.map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        required
        label="Priorité de l’étude"
        value={value.priority_id}
        onChange={(e) => set('priority_id', e.target.value)}
      >
        {options.priorities.map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.label}
          </MenuItem>
        ))}
      </TextField>
      {simulation ? (
        <TextField
          select
          required
          label="Priorité du parc pour la simulation"
          helperText="Ce scénario ne modifie pas le référentiel du parc."
          value={value.park_priority}
          onChange={(e) => set('park_priority', e.target.value)}
        >
          {['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map((p) => (
            <MenuItem key={p} value={p}>
              {p}
            </MenuItem>
          ))}
        </TextField>
      ) : (
        <Typography>
          Priorité du parc (référentiel) :{' '}
          {options.parks.find((p) => p.id === value.vehicle_park_id)
            ?.priority ?? 'Choisir un parc'}
        </Typography>
      )}
      <TextField
        select
        label="Compétences nécessaires"
        value={value.required_skill_ids}
        slotProps={{ select: { multiple: true } }}
        onChange={(e) =>
          set(
            'required_skill_ids',
            typeof e.target.value === 'string'
              ? e.target.value.split(',')
              : e.target.value,
          )
        }
      >
        {options.skills.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.label}
          </MenuItem>
        ))}
      </TextField>
      {planning && (
        <TextField
          type="number"
          required={simulation}
          label="Charge estimée (h)"
          value={value.planned_hours}
          onChange={(e) => set('planned_hours', e.target.value)}
          slotProps={{ htmlInput: { min: 0, step: 0.01, max: 99999999.99 } }}
        />
      )}
      {(['start_date', 'requested_end_date', 'planned_end_date'] as const)
        .filter((key) => planning || key !== 'planned_end_date')
        .map((key, i) => (
          <TextField
            key={key}
            type="date"
            required={key !== 'planned_end_date'}
            label={
              [
                'Date de début',
                'Date de fin souhaitée',
                'Date de fin planifiée',
              ][i]
            }
            value={value[key]}
            onChange={(e) => set(key, e.target.value)}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: {
                min: key === 'start_date' ? undefined : value.start_date,
              },
            }}
          />
        ))}
    </>
  );
}
export function StudyForm() {
  const location = useLocation();
  const initial = location.state as {
    demand?: Demand;
    responsible_id?: string;
    section_id?: string;
  } | null;
  const [demand, setDemand] = useState<Demand>(
    initial?.demand ?? blankDemand(),
  );
  const [fields, setFields] = useState({
    title: '',
    description: '',
    client: '',
    beneficiary: '',
    technical_contact: '',
    prescriber: '',
    budget_code: '',
    section_id: initial?.section_id ?? '',
    responsible_id: initial?.responsible_id ?? '',
    status_id: '',
  });
  const [nature, setNature] = useState('');
  const [rac, setRac] = useState(false),
    [innovation, setInnovation] = useState(false);
  const options = useStudyOptions(),
    api = useApi(),
    cache = useQueryClient();
  const me = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () =>
      api<{ role_code: string; permissions: string[] }>('/users/me'),
  });
  const canAssign =
    me.data?.permissions.includes('assignments.manage') ?? false;
  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        ...fields,
        section_id: canAssign ? fields.section_id || null : null,
        responsible_id: canAssign ? fields.responsible_id || null : null,
        site_id: demand.site_id,
        vehicle_park_id: demand.vehicle_park_id,
        priority_id: demand.priority_id,
        required_skill_ids: demand.required_skill_ids,
        planned_hours: null,
        start_date: demand.start_date,
        requested_end_date: demand.requested_end_date,
        planned_end_date: null,
        nature: nature || null,
        is_rac: rac,
        is_innovation: innovation,
      };
      return api<{ reference: string }>('/studies', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: async () => {
      await Promise.all(
        ['studies', 'planning-report', 'assignment', 'audit'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  const labels = {
    title: 'Intitulé',
    description: 'Description',
    client: 'Client',
    beneficiary: 'Bénéficiaire',
    technical_contact: 'Contact technique',
    prescriber: 'Prescripteur',
    budget_code: 'Code budgétaire',
  };
  return (
    <Stack
      gap={2}
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Typography variant="h5">Créer une étude</Typography>
      {options.error && <Alert severity="error">{options.error.message}</Alert>}
      {save.error && <Alert severity="error">{save.error.message}</Alert>}
      {save.isSuccess ? (
        <Alert severity="success">
          Étude {save.data.reference} créée.{' '}
          {canAssign
            ? 'Le RP peut maintenant la planifier.'
            : 'En attente d’affectation locale.'}
        </Alert>
      ) : (
        options.data && (
          <>
            <Stepper alternativeLabel activeStep={0}>
              {[
                'Décrire le besoin',
                'Affectation locale',
                'Planification RP',
              ].map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
            <Alert severity="info">
              Référence automatique AAAA-MM-XXXX à l’enregistrement. Le
              responsable affecté renseignera la charge estimée et la fin
              planifiée.
            </Alert>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2,
              }}
            >
              <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
                1. Besoin et interlocuteurs
              </Typography>
              <TextField
                select
                label="Nature de l’étude"
                value={nature}
                onChange={(e) => setNature(e.target.value)}
              >
                <MenuItem value="">À qualifier</MenuItem>
                {studyNatures.map((n) => (
                  <MenuItem key={n} value={n}>
                    {n}
                  </MenuItem>
                ))}
              </TextField>
              {Object.entries(labels).map(([key, label]) => (
                <TextField
                  key={key}
                  required
                  label={label}
                  multiline={key === 'description'}
                  value={fields[key as keyof typeof labels]}
                  onChange={(e) =>
                    setFields({ ...fields, [key]: e.target.value })
                  }
                  slotProps={{
                    htmlInput: {
                      maxLength:
                        key === 'description'
                          ? 10000
                          : key === 'title'
                            ? 240
                            : key === 'budget_code'
                              ? 80
                              : 160,
                    },
                  }}
                />
              ))}
              <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
                2. Périmètre et échéance souhaitée
              </Typography>
              <DemandFields
                planning={false}
                value={demand}
                options={options.data}
                onChange={(next) => {
                  setDemand(next);
                  if (next.site_id !== demand.site_id)
                    setFields({
                      ...fields,
                      section_id: '',
                      responsible_id: '',
                    });
                }}
              />
              {canAssign && (
                <>
                  <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
                    3. Affectation locale
                  </Typography>
                  <TextField
                    select
                    required
                    label="Section attribuée"
                    value={fields.section_id}
                    onChange={(e) =>
                      setFields({
                        ...fields,
                        section_id: e.target.value,
                        responsible_id: '',
                      })
                    }
                  >
                    {options.data.sections
                      .filter((s) => s.site_id === demand.site_id)
                      .map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.label}
                        </MenuItem>
                      ))}
                  </TextField>
                  <TextField
                    select
                    required
                    label="Responsable de projet"
                    value={fields.responsible_id}
                    onChange={(e) =>
                      setFields({ ...fields, responsible_id: e.target.value })
                    }
                  >
                    {options.data.people
                      .filter(
                        (p) =>
                          p.site_id === demand.site_id &&
                          p.section_id === fields.section_id &&
                          demand.required_skill_ids.every((id) =>
                            p.specialities.some((s) => s.skill_id === id),
                          ),
                      )
                      .map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          {p.name}
                        </MenuItem>
                      ))}
                  </TextField>
                </>
              )}
              <TextField
                select
                required
                label="Statut"
                value={fields.status_id}
                onChange={(e) =>
                  setFields({ ...fields, status_id: e.target.value })
                }
              >
                {options.data.statuses.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
              <FormControlLabel
                label="RAC"
                control={
                  <Checkbox checked={rac} onChange={(_, v) => setRac(v)} />
                }
              />
              <FormControlLabel
                label="Innovation"
                control={
                  <Checkbox
                    checked={innovation}
                    onChange={(_, v) => setInnovation(v)}
                  />
                }
              />
            </Box>
            <Button
              type="submit"
              variant="contained"
              disabled={save.isPending || !me.data}
            >
              {canAssign
                ? 'Créer et affecter l’étude'
                : 'Créer l’étude à affecter'}
            </Button>
          </>
        )
      )}
    </Stack>
  );
}
