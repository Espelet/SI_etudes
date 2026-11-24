/** Manage the authorized association between a study and a client organization. */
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
import { allReferences, useApi } from './api';

export function ClientOrganizationLink() {
  const api = useApi(),
    cache = useQueryClient();
  const [query, setQuery] = useState(''),
    [study, setStudy] = useState(''),
    [org, setOrg] = useState(''),
    [confirm, setConfirm] = useState(false);
  const organizations = useQuery({
    queryKey: ['client-organizations'],
    queryFn: () => allReferences(api, 'client-organizations'),
  });
  const studies = useQuery({
    queryKey: ['client-link-studies', query],
    queryFn: () =>
      api<{
        items: {
          id: string;
          reference: string;
          title: string;
          organization_id: string | null;
        }[];
      }>(`/studies?limit=200&q=${encodeURIComponent(query)}`),
  });
  const save = useMutation({
    mutationFn: () =>
      api(`/client-links/${study}`, {
        method: 'PUT',
        body: JSON.stringify({ organization_id: org }),
      }),
    onSuccess: async () => {
      setConfirm(false);
      setStudy('');
      await cache.invalidateQueries({ queryKey: ['client-link-studies'] });
    },
  });
  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 3 }}>
      <Stack gap={2}>
        <Typography variant="h6">
          Rattacher une étude existante à un organisme Client
        </Typography>
        <Typography>
          Ce rattachement ouvre la consultation externe à tous les membres de
          l’organisme. Aucun commentaire interne ni ancienne échéance n’est
          publié automatiquement.
        </Typography>
        <TextField
          label="Rechercher l’étude par titre"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setStudy('');
            setConfirm(false);
          }}
        />
        <TextField
          select
          label="Étude à rattacher"
          value={study}
          onChange={(e) => {
            setStudy(e.target.value);
            setConfirm(false);
          }}
        >
          <MenuItem value="">Choisir</MenuItem>
          {studies.data?.items
            .filter((s) => !s.organization_id)
            .map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.reference} — {s.title}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          select
          label="Organisme destinataire"
          value={org}
          onChange={(e) => {
            setOrg(e.target.value);
            setConfirm(false);
          }}
        >
          <MenuItem value="">Choisir</MenuItem>
          {organizations.data
            ?.filter((o) => o.is_active)
            .map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.label}
              </MenuItem>
            ))}
        </TextField>
        {(save.error || organizations.error || studies.error) && (
          <Alert severity="error">
            {(save.error || organizations.error || studies.error)?.message}
          </Alert>
        )}
        {save.isSuccess && (
          <Alert severity="success">
            Rattachement enregistré et historisé.
          </Alert>
        )}
        {confirm ? (
          <Alert severity="warning">
            Confirmer l’ouverture du suivi externe à cet organisme ?
            <Button disabled={save.isPending} onClick={() => save.mutate()}>
              Confirmer le rattachement
            </Button>
            <Button onClick={() => setConfirm(false)}>Annuler</Button>
          </Alert>
        ) : (
          <Button disabled={!study || !org} onClick={() => setConfirm(true)}>
            Rattacher l’étude
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
