/**
 * Render administration forms and lists from the selected reference resource
 * configuration.
 */
import { Checkbox } from '../design-system/components';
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
import { resources } from './types';
import type { Page, Reference, ResourceKey } from './types';

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Code obligatoire')
    .max(40)
    .regex(/^[A-Z0-9_-]+$/, 'Majuscules, chiffres, tirets uniquement'),
  label: z.string().trim().min(1, 'Libellé obligatoire').max(160),
  is_active: z.boolean(),
  parent: z.string(),
  priority: z
    .enum(['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'])
    .or(z.literal('')),
});
type Values = z.infer<typeof schema>;

function ReferenceForm({
  resource,
  item,
  onClose,
}: {
  resource: ResourceKey;
  item: Reference | null;
  onClose: () => void;
}) {
  const definition = resources.find((value) => value.key === resource)!;
  const api = useApi();
  const cache = useQueryClient();
  const parentKey = 'parent' in definition ? definition.parent : null;
  const parentResource =
    'parentResource' in definition ? definition.parentResource : null;
  const parents = useQuery({
    queryKey: ['options', parentResource],
    queryFn: () => allReferences(api, parentResource!),
    enabled: Boolean(parentResource),
  });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: item?.code ?? '',
      label: item?.label ?? '',
      is_active: item?.is_active ?? true,
      parent: item && parentKey ? (item[parentKey] ?? '') : '',
      priority: item?.priority ?? '',
    },
  });
  const save = useMutation({
    mutationFn: async (values: Values) => {
      if (parentKey && !values.parent) {
        form.setError('parent', { message: 'Sélection obligatoire' });
        throw new Error('Sélectionnez le rattachement.');
      }
      if (resource === 'vehicle-parks' && !values.priority) {
        form.setError('priority', { message: 'Sélection obligatoire' });
        throw new Error('Sélectionnez la priorité.');
      }
      const payload = {
        code: values.code,
        label: values.label,
        is_active: values.is_active,
        ...(parentKey ? { [parentKey]: values.parent } : {}),
        ...(resource === 'vehicle-parks' ? { priority: values.priority } : {}),
      };
      return api<Reference>(`/${resource}${item ? `/${item.id}` : ''}`, {
        method: item ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['references'] });
      await cache.invalidateQueries({ queryKey: ['options'] });
      onClose();
    },
  });
  const submit = form.handleSubmit((values) => save.mutate(values));
  return (
    <Dialog
      open
      onClose={save.isPending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <form onSubmit={submit} noValidate>
        <DialogTitle>
          {item ? 'Modifier' : 'Créer'} — {definition.label}
        </DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            {save.isError && (
              <Alert severity="error">{save.error.message}</Alert>
            )}
            {parents.isError && (
              <Alert severity="error">{parents.error.message}</Alert>
            )}
            <TextField
              label="Code"
              {...form.register('code')}
              error={Boolean(form.formState.errors.code)}
              helperText={form.formState.errors.code?.message}
            />
            <TextField
              label="Libellé"
              {...form.register('label')}
              error={Boolean(form.formState.errors.label)}
              helperText={form.formState.errors.label?.message}
            />
            {parentKey && (
              <Controller
                name="parent"
                control={form.control}
                render={({ field }) => (
                  <TextField
                    select
                    label={
                      'parentLabel' in definition ? definition.parentLabel : ''
                    }
                    {...field}
                    error={Boolean(form.formState.errors.parent)}
                    helperText={form.formState.errors.parent?.message}
                  >
                    <MenuItem value="">Sélectionner</MenuItem>
                    {parents.data
                      ?.filter((p) => p.is_active || p.id === field.value)
                      .map((p) => (
                        <MenuItem value={p.id} key={p.id}>
                          {p.label}
                          {!p.is_active ? ' (désactivé)' : ''}
                        </MenuItem>
                      ))}
                  </TextField>
                )}
              />
            )}
            {resource === 'vehicle-parks' && (
              <Controller
                name="priority"
                control={form.control}
                render={({ field }) => (
                  <TextField
                    select
                    label="Priorité"
                    {...field}
                    error={Boolean(form.formState.errors.priority)}
                    helperText={form.formState.errors.priority?.message}
                  >
                    <MenuItem value="">Sélectionner</MenuItem>
                    {['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map(
                      (priority) => (
                        <MenuItem key={priority} value={priority}>
                          {priority}
                        </MenuItem>
                      ),
                    )}
                  </TextField>
                )}
              />
            )}
            <Controller
              name="is_active"
              control={form.control}
              render={({ field }) => (
                <Checkbox
                  label="Actif"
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
          <Button disabled={save.isPending} onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" variant="contained" disabled={save.isPending}>
            Enregistrer
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function ReferencePage() {
  const [resource, setResource] = useState<ResourceKey>('sites');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Reference | null | undefined>(
    undefined,
  );
  const api = useApi();
  const data = useQuery({
    queryKey: ['references', resource, page],
    queryFn: () =>
      api<Page<Reference>>(`/${resource}?offset=${page * 50}&limit=50`),
  });
  const columns: ColumnDef<Reference>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'label', header: 'Libellé' },
    ...(resource === 'vehicle-parks'
      ? [
          {
            accessorKey: 'priority',
            header: 'Priorité',
          },
        ]
      : []),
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
          aria-label={`Modifier ${row.original.label}`}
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
        Référentiels et parcs
      </Typography>
      <Stack direction="row" gap={2} sx={{ mb: 3 }}>
        <TextField
          select
          label="Référentiel"
          value={resource}
          sx={{ minWidth: 240 }}
          onChange={(event) => {
            setResource(event.target.value as ResourceKey);
            setPage(0);
          }}
        >
          {resources.map((item) => (
            <MenuItem key={item.key} value={item.key}>
              {item.label}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={() => setEditing(null)}>
          Créer
        </Button>
      </Stack>
      {data.isPending && <Typography role="status">Chargement…</Typography>}
      {data.isError && <Alert severity="error">{data.error.message}</Alert>}
      {data.data && (
        <DataTable
          caption={
            resources.find((item) => item.key === resource)?.label ??
            'Référentiel'
          }
          rows={data.data.items}
          columns={columns}
          total={data.data.total}
          page={page}
          onPage={setPage}
        />
      )}
      {editing !== undefined && (
        <ReferenceForm
          key={`${resource}-${editing?.id ?? 'new'}`}
          resource={resource}
          item={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
