/**
 * Shared study intake form configured by profile; planning and assignment retain
 * separate workflows.
 */
import {
  Select,
  Input,
  Textarea,
  Message,
  Button,
} from '../design-system/components';
import { useState } from 'react';
import { Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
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
  external = false,
}: {
  value: Demand;
  onChange: (value: Demand) => void;
  options: StudyOptions;
  simulation?: boolean;
  planning?: boolean;
  external?: boolean;
}) {
  const set = (key: keyof Demand, next: string | string[]) =>
    onChange({ ...value, [key]: next });
  return (
    <>
      {!external && (
        <Select
          required
          label="Site / bureau d’études"
          value={value.site_id}
          onChange={(e) => set('site_id', e.target.value)}
        >
          {options.sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      )}
      <Select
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
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </Select>
      <Select
        required
        label="Priorité de l’étude"
        value={value.priority_id}
        onChange={(e) => set('priority_id', e.target.value)}
      >
        {options.priorities.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </Select>
      {!external &&
        (simulation ? (
          <Select
            required
            label="Priorité du parc pour la simulation"
            hint="Ce scénario ne modifie pas le référentiel du parc."
            value={value.park_priority}
            onChange={(e) => set('park_priority', e.target.value)}
          >
            {['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        ) : (
          <Typography>
            Priorité du parc (référentiel) :{' '}
            {options.parks.find((p) => p.id === value.vehicle_park_id)
              ?.priority ?? 'Choisir un parc'}
          </Typography>
        ))}
      {!external && (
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
      )}
      {planning && (
        <Input
          type="number"
          required={simulation}
          label="Charge estimée (h)"
          value={value.planned_hours}
          onChange={(e) => set('planned_hours', e.target.value)}
          min={0}
          step={0.01}
          max={99999999.99}
        />
      )}
      {(['start_date', 'requested_end_date', 'planned_end_date'] as const)
        .filter((key) =>
          external
            ? key === 'requested_end_date'
            : planning || key !== 'planned_end_date',
        )
        .map((key) => (
          <Input
            key={key}
            type="date"
            required={key !== 'planned_end_date'}
            label={
              {
                start_date: 'Date de début',
                requested_end_date: 'Date de fin souhaitée',
                planned_end_date: 'Date de fin planifiée',
              }[key]
            }
            value={value[key]}
            onChange={(e) => set(key, e.target.value)}
            min={key === 'start_date' ? undefined : value.start_date}
          />
        ))}
    </>
  );
}
export function StudyForm({
  external = false,
  onCreated,
}: {
  external?: boolean;
  onCreated?: (study: { id: string; reference: string }) => void;
}) {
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
  });
  const [nature, setNature] = useState('');
  const internalOptions = useStudyOptions(!external),
    api = useApi(),
    cache = useQueryClient();
  const me = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () =>
      api<{ role_code: string; permissions: string[] }>('/users/me'),
  });
  const clientOptions = useQuery({
    queryKey: ['client-options'],
    enabled: external,
    queryFn: () =>
      api<{
        organization: string;
        parks: { id: string; label: string }[];
        priorities: { id: string; label: string; code: string }[];
      }>('/client/options'),
  });
  const options = external
    ? {
        error: clientOptions.error,
        data: clientOptions.data
          ? ({
              sites: [],
              sections: [],
              people: [],
              skills: [],
              statuses: [],
              parks: clientOptions.data.parks.map((p) => ({
                ...p,
                code: '',
                site_id: null,
                priority: null,
                is_active: true,
              })),
              priorities: clientOptions.data.priorities.map((p) => ({
                ...p,
                site_id: null,
                priority: null,
                is_active: true,
              })),
            } as StudyOptions)
          : undefined,
      }
    : internalOptions;
  const canAssign =
    !external && (me.data?.permissions.includes('assignments.manage') ?? false);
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
      };
      return api<{ id: string; reference: string }>(
        external ? '/client/studies' : '/studies',
        {
          method: 'POST',
          body: JSON.stringify(
            external
              ? {
                  title: fields.title,
                  description: fields.description,
                  beneficiary: fields.beneficiary,
                  technical_contact: fields.technical_contact,
                  budget_code: fields.budget_code,
                  vehicle_park_id: demand.vehicle_park_id,
                  nature,
                  priority_id: demand.priority_id,
                  requested_end_date: demand.requested_end_date,
                }
              : payload,
          ),
        },
      );
    },
    onSuccess: async (study) => {
      onCreated?.(study);
      await Promise.all(
        [
          'studies',
          'planning-report',
          'assignment',
          'audit',
          'client-studies',
        ].map((key) => cache.invalidateQueries({ queryKey: [key] })),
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
      {options.error && (
        <Message severity="error">{options.error.message}</Message>
      )}
      {save.error && <Message severity="error">{save.error.message}</Message>}
      {save.isSuccess ? (
        <Message severity="success">
          Étude {save.data.reference} créée.{' '}
          {external
            ? 'Son dépôt ne vaut pas encore acceptation.'
            : canAssign
              ? 'En attente de validation centrale avant planification par le RP.'
              : 'En attente d’affectation locale.'}
        </Message>
      ) : (
        options.data && (
          <>
            <section aria-label="Après la création de l’étude">
              <h2 className="fr-h6">Après la création de l’étude</h2>
              <ol className="fr-text--sm">
                <li>
                  Le pilote central valide le besoin et son site de réalisation.
                </li>
                <li>
                  Le pilote local affecte l’étude à une section et à un
                  responsable de projet.
                </li>
                <li>
                  Le responsable de projet propose une planification, validée
                  par le chef de section et le pilote local.
                </li>
              </ol>
            </section>
            <Message severity="info" announce={false}>
              Référence automatique AAAA-MM-XXXX à l’enregistrement. Le
              responsable affecté renseignera la charge estimée et la fin
              planifiée.
            </Message>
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
              <Select
                required

                label="Nature de l’étude"
                placeholder={null}
                value={nature}
                onChange={(e) => setNature(e.target.value)}
              >
                <option value="" disabled>
                  Choisir une nature
                </option>
                {studyNatures.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
              {Object.entries(labels)
                .filter(
                  ([key]) =>
                    !external || !['client', 'prescriber'].includes(key),
                )
                .map(([key, label]) => {
                  const Field = key === 'description' ? Textarea : Input;
                  return (
                    <Field
                      key={key}
                      required
                      label={label}
                      value={fields[key as keyof typeof labels]}
                      onChange={(e) =>
                        setFields({ ...fields, [key]: e.target.value })
                      }
                      maxLength={
                        key === 'description'
                          ? 10000
                          : key === 'title'
                            ? 240
                            : key === 'budget_code'
                              ? 80
                              : 160
                      }
                    />
                  );
                })}
              <Typography variant="h6" sx={{ gridColumn: '1 / -1' }}>
                2. Périmètre et échéance souhaitée
              </Typography>
              <DemandFields
                planning={false}
                external={external}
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
                  <Select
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
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                  </Select>
                  <Select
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
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </Select>
                </>
              )}
            </Box>
            <Button
              type="submit"
              priority="primary"
              busy={save.isPending}
              disabled={!me.data}
            >
              {external
                ? 'Créer l’étude'
                : canAssign
                  ? 'Créer et affecter l’étude'
                  : 'Créer l’étude à affecter'}
            </Button>
          </>
        )
      )}
    </Stack>
  );
}
