/** Browse paginated audit events without exposing editing actions. */
import { Modal } from '../design-system/components';
import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { allReferences, useApi } from './api';
import { resources } from './types';
import type { AuditEntry, Page, Role } from './types';

const fields: Record<string, string> = {
  display_name: 'Nom',
  email: 'Adresse électronique',
  role_code: 'Profil',
  site_id: 'Site',
  section_id: 'Section',
  skill_ids: 'Compétences',
  code: 'Code',
  label: 'Libellé',
  is_active: 'Actif',
  priority: 'Priorité',
  subject: 'Identifiant de connexion',
  decision_reason: 'Motif de la décision',
  recommendation_score: 'Score lors de la décision',
  recommendation_revision: 'Empreinte des propositions',
  responsible_id: 'Responsable de projet',
  week: 'Semaine',
  comment: 'Observation',
  reviewed_at: 'Date du contrôle',
  number: 'Numéro documentaire',
  type_label: 'Type documentaire',
  versions: 'Versions documentaires',
};
export function AuditPage() {
  const api = useApi();
  const [page, setPage] = useState(0);
  const [resource, setResource] = useState('');
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const data = useQuery({
    queryKey: ['audit', page, resource],
    queryFn: () =>
      api<Page<AuditEntry>>(
        `/audit-logs?offset=${page * 50}&limit=50${resource ? `&resource=${resource}` : ''}`,
      ),
  });
  const labels = useQuery({
    queryKey: ['options', 'audit-labels'],
    queryFn: async () => {
      const entries = await Promise.all(
        resources.map((resource) => allReferences(api, resource.key)),
      );
      const roles = await api<Role[]>('/roles');
      return new Map([
        ...entries.flat().map((item) => [item.id, item.label] as const),
        ...roles.map((role) => [role.code, role.label] as const),
      ]);
    },
  });
  function display(value: unknown): string {
    if (value === null || value === undefined) return 'Non renseigné';
    if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
    if (Array.isArray(value)) return value.map(display).join(', ') || 'Aucune';
    return labels.data?.get(String(value)) ?? String(value);
  }
  // Stable cell components keep the opener mounted while its modal is open.
  const columns = useMemo<ColumnDef<AuditEntry>[]>(
    () => [
      {
        accessorKey: 'created_at',
        header: 'Date',
        cell: ({ row }) =>
          new Date(row.original.created_at).toLocaleString('fr-FR'),
      },
      {
        accessorKey: 'resource',
        header: 'Objet',
        cell: ({ row }) =>
          row.original.resource === 'users'
            ? 'Utilisateur'
            : (resources.find((r) => r.key === row.original.resource)?.label ??
              row.original.resource),
      },
      {
        accessorKey: 'action',
        header: 'Action',
        cell: ({ row }) =>
          ({
            created: 'Création',
            updated: 'Modification',
            bootstrap: 'Initialisation',
            assigned: 'Affectation',
            role_merged: 'Fusion de profil',
            weekly_reviewed: 'Contrôle hebdomadaire',
            document_reserved: 'Réservation documentaire',
            document_versioned: 'Nouvelle version documentaire',
          })[row.original.action] ?? row.original.action,
      },
      {
        id: 'name',
        header: 'Élément',
        cell: ({ row }) =>
          String(
            row.original.after.display_name ??
              row.original.after.label ??
              row.original.after.reference ??
              row.original.after.number ??
              '',
          ),
      },
      {
        id: 'actions',
        header: 'Détails',
        cell: ({ row }) => (
          <Button onClick={() => setSelected(row.original)}>Consulter</Button>
        ),
      },
    ],
    [],
  );
  return (
    <>
      <Typography variant="h5" component="h2" sx={{ mb: 3 }}>
        Historique des modifications
      </Typography>
      <TextField
        select
        label="Filtrer par objet"
        sx={{ mb: 3, minWidth: 240 }}
        value={resource}
        onChange={(event) => {
          setResource(event.target.value);
          setPage(0);
        }}
      >
        <MenuItem value="">Tous les objets</MenuItem>
        <MenuItem value="users">Utilisateurs</MenuItem>
        <MenuItem value="studies">Études</MenuItem>
        <MenuItem value="weekly-time-reviews">Contrôles hebdomadaires</MenuItem>
        {resources.map((r) => (
          <MenuItem key={r.key} value={r.key}>
            {r.label}
          </MenuItem>
        ))}
      </TextField>
      {data.isPending && <Typography role="status">Chargement…</Typography>}
      {data.isError && <Alert severity="error">{data.error.message}</Alert>}
      {data.data && (
        <DataTable
          caption="Journal d’audit"
          rows={data.data.items}
          columns={columns}
          total={data.data.total}
          page={page}
          onPage={setPage}
        />
      )}
      <Modal
        title="Détail de la modification"
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <>
            <Typography sx={{ mb: 2 }}>
              Auteur : {selected.actor_name ?? 'Initialisation système'}
            </Typography>
            <Stack gap={2}>
              {Object.entries(fields)
                .filter(
                  ([key]) =>
                    JSON.stringify(selected.before?.[key]) !==
                    JSON.stringify(selected.after[key]),
                )
                .map(([key, label]) => (
                  <Box key={key}>
                    <Typography fontWeight="bold">{label}</Typography>
                    <Typography sx={{ overflowWrap: 'anywhere' }}>
                      Avant : {display(selected.before?.[key])}
                    </Typography>
                    <Typography sx={{ overflowWrap: 'anywhere' }}>
                      Après : {display(selected.after[key])}
                    </Typography>
                  </Box>
                ))}
            </Stack>
          </>
        )}
      </Modal>
    </>
  );
}
