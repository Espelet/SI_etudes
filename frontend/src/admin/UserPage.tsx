/**
 * Manage user profiles and authorized organizational associations through
 * administration endpoints.
 */
import { Checkbox } from '../design-system/components';
import { ClientOrganizationLink } from './ClientOrganizationLink';
import { useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from './DataTable';
import { allReferences, useApi } from './api';
import type { Page, Role, UserRecord } from './types';

const schema = z.object({
  subject: z.string().trim().min(1, 'Identifiant obligatoire').max(255),
  display_name: z.string().trim().min(1, 'Nom obligatoire').max(160),
  email: z.email('Adresse électronique invalide').max(254),
  role_code: z.string().min(1, 'Profil obligatoire'),
  is_active: z.boolean(),
  organization_id: z.string(),
  site_id: z.string(),
  section_id: z.string(),
  skill_ids: z.array(z.string()).max(2, 'Deux spécialités maximum'),
});
type Values = z.infer<typeof schema>;
function UserForm({
  item,
  onClose,
}: {
  item: UserRecord | null;
  onClose: () => void;
}) {
  const api = useApi();
  const cache = useQueryClient();
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: () => api<Role[]>('/roles'),
  });
  const options = useQuery({
    queryKey: ['options', 'user-form'],
    queryFn: async () => {
      const [sites, sections, skills] = await Promise.all(
        ['sites', 'sections', 'skills'].map((resource) =>
          allReferences(api, resource),
        ),
      );
      return { sites, sections, skills };
    },
  });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: item?.subject ?? '',
      display_name: item?.display_name ?? '',
      email: item?.email ?? '',
      role_code: item?.role_code ?? '',
      is_active: item?.is_active ?? true,
      organization_id: item?.organization_id ?? '',
      site_id: item?.site_id ?? '',
      section_id: item?.section_id ?? '',
      skill_ids: item?.skill_ids ?? [],
    },
  });
  const organizations = useQuery({
    queryKey: ['client-organizations'],
    queryFn: () => allReferences(api, 'client-organizations'),
  });
  const site = form.watch('site_id');
  const save = useMutation({
    mutationFn: (values: Values) =>
      api<UserRecord>(`/users${item ? `/${item.id}` : ''}`, {
        method: item ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...values,
          organization_id:
            values.role_code === 'CLIENT'
              ? values.organization_id || null
              : null,
          site_id:
            values.role_code === 'CLIENT' ? null : values.site_id || null,
          skill_ids: values.role_code === 'CLIENT' ? [] : values.skill_ids,
          section_id:
            values.role_code === 'CLIENT' ? null : values.section_id || null,
        }),
      }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['users'] });
      await cache.invalidateQueries({ queryKey: ['me'] });
      onClose();
    },
  });
  return (
    <Dialog
      open
      onClose={save.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <form
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
        noValidate
      >
        <DialogTitle>
          {item ? 'Modifier l’utilisateur' : 'Créer un utilisateur'}
        </DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            {save.isError && (
              <Alert severity="error">{save.error.message}</Alert>
            )}
            {(options.isError || roles.isError) && (
              <Alert severity="error">
                Impossible de charger les référentiels.
              </Alert>
            )}
            <TextField
              label="Nom complet"
              {...form.register('display_name')}
              error={Boolean(form.formState.errors.display_name)}
              helperText={form.formState.errors.display_name?.message}
            />
            <TextField
              label="Adresse électronique"
              type="email"
              {...form.register('email')}
              error={Boolean(form.formState.errors.email)}
              helperText={form.formState.errors.email?.message}
            />
            <TextField
              label="Identifiant de connexion"
              {...form.register('subject')}
              slotProps={{ input: { readOnly: Boolean(item) } }}
              error={Boolean(form.formState.errors.subject)}
              helperText={
                form.formState.errors.subject?.message ??
                'Identifiant unique fourni par votre service d’identité.'
              }
            />
            <Controller
              name="role_code"
              control={form.control}
              render={({ field }) => (
                <TextField
                  select
                  label="Profil"
                  {...field}
                  onChange={(event) => {
                    field.onChange(event);
                    if (event.target.value !== 'CLIENT')
                      form.setValue('organization_id', '');
                    if (
                      ['CLIENT', 'SUPER_CLIENT'].includes(event.target.value)
                    ) {
                      form.setValue('site_id', '');
                      form.setValue('section_id', '');
                      form.setValue('skill_ids', []);
                    }
                  }}
                  error={Boolean(form.formState.errors.role_code)}
                  helperText={form.formState.errors.role_code?.message}
                >
                  <MenuItem value="">Sélectionner</MenuItem>
                  {roles.data?.map((role) => (
                    <MenuItem key={role.code} value={role.code}>
                      {role.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            {form.watch('role_code') === 'CLIENT' && (
              <>
                {organizations.error && (
                  <Alert severity="error">{organizations.error.message}</Alert>
                )}
                <Controller
                  name="organization_id"
                  control={form.control}
                  render={({ field }) => (
                    <TextField
                      required
                      select
                      label="Organisme Client"
                      {...field}
                    >
                      <MenuItem value="">Choisir un organisme</MenuItem>
                      {organizations.data
                        ?.filter((o) => o.is_active || o.id === field.value)
                        .map((o) => (
                          <MenuItem key={o.id} value={o.id}>
                            {o.label}
                            {o.is_active ? '' : ' (désactivé)'}
                          </MenuItem>
                        ))}
                    </TextField>
                  )}
                />
                <Alert severity="info">
                  Le Client verra toutes les études de cet organisme. Les
                  rattachements à une équipe et les compétences ne s’appliquent
                  pas à ce profil.
                </Alert>
              </>
            )}
            {form.watch('role_code') === 'SUPER_CLIENT' && (
              <Alert severity="info">
                Accès transverse en lecture seule aux études externes actives de
                tous les organismes, sans création ni accès aux données
                internes.
              </Alert>
            )}
            {!['CLIENT', 'SUPER_CLIENT'].includes(form.watch('role_code')) && (
              <>
                <Controller
                  name="site_id"
                  control={form.control}
                  render={({ field }) => (
                    <TextField
                      select
                      label="Site"
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        form.setValue('section_id', '');
                      }}
                    >
                      <MenuItem value="">Non rattaché</MenuItem>
                      {options.data?.sites
                        .filter((v) => v.is_active || v.id === field.value)
                        .map((v) => (
                          <MenuItem key={v.id} value={v.id}>
                            {v.label}
                          </MenuItem>
                        ))}
                    </TextField>
                  )}
                />
                <Controller
                  name="section_id"
                  control={form.control}
                  render={({ field }) => (
                    <TextField select label="Section" {...field}>
                      <MenuItem value="">Non rattaché</MenuItem>
                      {options.data?.sections
                        .filter(
                          (v) =>
                            v.site_id === site &&
                            (v.is_active || v.id === field.value),
                        )
                        .map((v) => (
                          <MenuItem key={v.id} value={v.id}>
                            {v.label}
                          </MenuItem>
                        ))}
                    </TextField>
                  )}
                />
                <Controller
                  name="skill_ids"
                  control={form.control}
                  render={({ field }) => (
                    <TextField
                      select
                      label="Compétences"
                      value={field.value}
                      slotProps={{ select: { multiple: true } }}
                      onChange={(event) =>
                        field.onChange(
                          typeof event.target.value === 'string'
                            ? event.target.value.split(',')
                            : event.target.value,
                        )
                      }
                    >
                      {options.data?.skills
                        .filter(
                          (v) => v.is_active || field.value.includes(v.id),
                        )
                        .map((v) => (
                          <MenuItem key={v.id} value={v.id}>
                            {v.label}
                          </MenuItem>
                        ))}
                    </TextField>
                  )}
                />
              </>
            )}
            <Controller
              name="is_active"
              control={form.control}
              render={({ field }) => (
                <Checkbox
                  label="Compte actif"
                  name={field.name}
                  checked={field.value}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  onChange={(event) => field.onChange(event.target.checked)}
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={save.isPending}>
            Annuler
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={save.isPending || options.isPending || roles.isPending}
          >
            Enregistrer
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function UserPage() {
  const api = useApi();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<UserRecord | null | undefined>(
    undefined,
  );
  const data = useQuery({
    queryKey: ['users', page, query],
    queryFn: () =>
      api<Page<UserRecord>>(
        `/users?q=${encodeURIComponent(query)}&offset=${page * 50}&limit=50`,
      ),
  });
  const roles = useQuery({
    queryKey: ['roles'],
    queryFn: () => api<Role[]>('/roles'),
  });
  const columns: ColumnDef<UserRecord>[] = [
    { accessorKey: 'display_name', header: 'Nom' },
    { accessorKey: 'email', header: 'Adresse électronique' },
    {
      accessorKey: 'role_code',
      header: 'Profil',
      cell: ({ row }) =>
        roles.data?.find((role) => role.code === row.original.role_code)
          ?.label ?? row.original.role_code,
    },
    {
      accessorKey: 'is_active',
      header: 'État',
      cell: (info) => (
        <Chip size="small" label={info.getValue() ? 'Actif' : 'Désactivé'} />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <Button
          aria-label={`Modifier ${row.original.display_name}`}
          onClick={() => setEditing(row.original)}
        >
          Modifier
        </Button>
      ),
    },
  ];
  return (
    <>
      <Typography variant="h5" component="h2" sx={{ mb: 3 }}>
        Utilisateurs
      </Typography>
      <Stack direction="row" gap={2} sx={{ mb: 3 }}>
        <TextField
          label="Rechercher par nom"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }}
        />
        <Button variant="contained" onClick={() => setEditing(null)}>
          Créer un utilisateur
        </Button>
      </Stack>
      {data.isPending && <Typography role="status">Chargement…</Typography>}
      {data.isError && <Alert severity="error">{data.error.message}</Alert>}
      {data.data && (
        <DataTable
          caption="Utilisateurs"
          rows={data.data.items}
          columns={columns}
          total={data.data.total}
          page={page}
          onPage={setPage}
        />
      )}
      <ClientOrganizationLink />
      {editing !== undefined && (
        <UserForm
          key={editing?.id ?? 'new'}
          item={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
