/**
 * Edit the permitted team’s monthly capacity, daily-hour limits and specialty
 * allocations.
 */
import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi, allReferences } from './api';

interface Person {
  id: string;
  name: string;
  email: string;
  role: string;
  site_id: string | null;
  section_id: string | null;
  active: boolean;
  daily_hours: string;
  specialities: { skill_id: string; percentage: string }[];
  months: { month: string; percentage: string }[];
}
function PersonEditor({
  person,
  skills,
}: {
  person: Person;
  skills: { id: string; label: string }[];
}) {
  const api = useApi();
  const cache = useQueryClient();
  const [hours, setHours] = useState(person.daily_hours);
  const [specialities, setSpecialities] = useState(person.specialities);
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  );
  const [percentage, setPercentage] = useState<string | null>(null);
  const total = specialities.reduce((sum, s) => sum + Number(s.percentage), 0);
  const invalidate = async () => {
    await cache.invalidateQueries({ queryKey: ['workforce'] });
    await cache.invalidateQueries({ queryKey: ['planning-report'] });
    await cache.invalidateQueries({ queryKey: ['planning-options'] });
  };
  const profile = useMutation({
    mutationFn: () =>
      api(`/planning/team/${person.id}`, {
        method: 'PUT',
        body: JSON.stringify({ daily_hours: hours, specialities }),
      }),
    onSuccess: invalidate,
  });
  const monthly = useMutation({
    mutationFn: () =>
      api(`/planning/team/${person.id}/months/${month}-01`, {
        method: 'PUT',
        body: JSON.stringify({
          percentage:
            percentage ??
            person.months.find((m) => m.month === `${month}-01`)?.percentage ??
            '100',
        }),
      }),
    onSuccess: invalidate,
  });
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack gap={2}>
        <Typography variant="h6">{person.name}</Typography>
        <Typography>
          {person.email} · {person.role} · {person.active ? 'Actif' : 'Inactif'}
        </Typography>
        <Stack
          component="form"
          gap={2}
          onSubmit={(e) => {
            e.preventDefault();
            profile.mutate();
          }}
        >
          <TextField
            label={`Plafond journalier de ${person.name} (h)`}
            type="number"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            required
            slotProps={{ htmlInput: { min: 0, max: 24, step: 0.01 } }}
          />
          {specialities.map((s, i) => (
            <Stack key={i} direction="row" gap={2}>
              <TextField
                select
                label={`Spécialité ${i + 1}`}
                value={s.skill_id}
                onChange={(e) =>
                  setSpecialities(
                    specialities.map((a, j) =>
                      i === j ? { ...a, skill_id: e.target.value } : a,
                    ),
                  )
                }
                sx={{ minWidth: 220 }}
              >
                <MenuItem value="">Choisir</MenuItem>
                {skills.map((skill) => (
                  <MenuItem key={skill.id} value={skill.id}>
                    {skill.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label={`Pourcentage spécialité ${i + 1}`}
                type="number"
                value={s.percentage}
                onChange={(e) =>
                  setSpecialities(
                    specialities.map((a, j) =>
                      i === j ? { ...a, percentage: e.target.value } : a,
                    ),
                  )
                }
                required
                slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01 } }}
              />
              <Button
                onClick={() =>
                  setSpecialities(specialities.filter((_, j) => j !== i))
                }
              >
                Retirer
              </Button>
            </Stack>
          ))}
          <Button
            disabled={specialities.length >= 2}
            onClick={() =>
              setSpecialities([
                ...specialities,
                { skill_id: '', percentage: '0' },
              ])
            }
          >
            Ajouter une spécialité
          </Button>
          <Typography>
            Total spécialités : {total} % / 100 % (deux maximum)
          </Typography>
          <Button
            type="submit"
            disabled={
              profile.isPending ||
              total > 100 ||
              specialities.length > 2 ||
              specialities.some((s) => !s.skill_id)
            }
          >
            Enregistrer le profil capacitaire
          </Button>
        </Stack>
        <Stack
          component="form"
          direction="row"
          gap={2}
          onSubmit={(e) => {
            e.preventDefault();
            monthly.mutate();
          }}
        >
          <TextField
            label={`Mois de ${person.name}`}
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPercentage(null);
            }}
            required
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Disponibilité mensuelle (%)"
            type="number"
            value={
              percentage ??
              person.months.find((m) => m.month === `${month}-01`)
                ?.percentage ??
              '100'
            }
            onChange={(e) => setPercentage(e.target.value)}
            required
            slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01 } }}
          />
          <Button type="submit" disabled={monthly.isPending}>
            Enregistrer le mois
          </Button>
        </Stack>
        <Typography>
          {person.months.length
            ? person.months
                .map((m) => `${m.month.slice(0, 7)} : ${m.percentage} %`)
                .join(' · ')
            : 'Aucun mois personnalisé — disponibilité de 100 %.'}
        </Typography>
        {[profile.error, monthly.error].filter(Boolean).map((e, i) => (
          <Alert key={i} severity="error">
            {e?.message}
          </Alert>
        ))}
        {(profile.isSuccess || monthly.isSuccess) && (
          <Alert severity="success">Enregistré.</Alert>
        )}
      </Stack>
    </Paper>
  );
}
export function WorkforceWorkspace() {
  const api = useApi();
  const [q, setQ] = useState('');
  const people = useQuery({
    queryKey: ['workforce'],
    queryFn: () => api<Person[]>('/planning/team'),
  });
  const skills = useQuery({
    queryKey: ['workforce-skills'],
    queryFn: () => allReferences(api, 'skills'),
  });
  return (
    <Stack gap={3}>
      <Typography variant="h5">Équipe et maquette capacitaire</Typography>
      <Typography>
        Plafond de pointage : 7,6 h par jour par défaut. Le taux mensuel (0 à
        100 %) ajuste la capacité prévisionnelle, sans changer le plafond de
        saisie. Les mois non renseignés valent 100 %. La capacité par spécialité
        dépend de son pourcentage ; le solde non attribué reste non spécialisé.
      </Typography>
      <TextField
        label="Rechercher une personne"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {[people.error, skills.error].filter(Boolean).map((e, i) => (
        <Alert key={i} severity="error">
          {e?.message}
        </Alert>
      ))}
      {people.data
        ?.filter((p) =>
          `${p.name} ${p.email}`.toLowerCase().includes(q.toLowerCase()),
        )
        .map((p) => (
          <PersonEditor key={p.id} person={p} skills={skills.data ?? []} />
        ))}
    </Stack>
  );
}
