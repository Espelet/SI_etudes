/**
 * Resolve effective permissions and expose the matching workspace navigation and role-
 * test controls.
 */
import { WorkspaceNavigation } from '../design-system/WorkspaceNavigation';
import { SuperClientWorkspace } from './SuperClientWorkspace';
import { ClientWorkspace } from './ClientWorkspace';
import { DocumentWorkspace } from './DocumentWorkspace';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/context';
import { useApi } from './api';
import type { Me } from './types';
import { ProjectWorkspace } from './ProjectWorkspace';
import { LocalWorkspace } from './LocalWorkspace';

export function AdminLayout() {
  const auth = useAuth();
  const { pathname } = useLocation();
  const api = useApi();
  const cache = useQueryClient();
  const demo = useMutation({
    mutationFn: () =>
      api<{ created: number }>('/users/me/test-data', { method: 'POST' }),
    onSuccess: async () => {
      await cache.invalidateQueries();
    },
  });
  const me = useQuery({
    queryKey: ['me', auth.user?.profile.sub, auth.testRole],
    queryFn: () => api<Me>('/users/me'),
    enabled: Boolean(auth.user),
    retry: false,
  });
  if (!auth.ready)
    return (
      <Container sx={{ py: 8 }}>
        <CircularProgress aria-label="Chargement" />
      </Container>
    );
  if (!auth.user)
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Se connecter au SI Études
        </Typography>
        <Typography sx={{ mb: 3 }}>
          Utilisez votre compte pour accéder à votre espace.
        </Typography>
        {(auth.error || !auth.manager) && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {auth.error ??
              'La connexion n’est pas disponible. Contactez votre administrateur.'}
          </Alert>
        )}
        <Button
          variant="contained"
          disabled={!auth.manager}
          onClick={() => void auth.signIn()}
        >
          Se connecter
        </Button>
      </Container>
    );
  return (
    <div className="fr-container fr-py-4w">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        gap={2}
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            Mon espace
          </Typography>
          <Typography variant="h4" component="h1">
            {me.data?.effective_role_code === 'PILOTE_CENTRAL'
              ? 'Pilotage central'
              : me.data?.effective_role_code === 'ADMIN'
                ? 'Administration'
                : 'SI Études'}
          </Typography>
        </Box>
        <Button onClick={() => void auth.signOut()}>Se déconnecter</Button>
      </Stack>
      {me.isPending && <CircularProgress aria-label="Chargement du profil" />}
      {me.isError && <Alert severity="error">{me.error.message}</Alert>}
      {me.data && (
        <>
          <Typography sx={{ mb: 2 }}>
            Connecté : {me.data.display_name}
          </Typography>
          {me.data.role_testing_enabled && (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              alignItems={{ xs: 'stretch', md: 'center' }}
              gap={2}
              sx={{ mb: 3, p: 2, bgcolor: 'action.hover' }}
            >
              <TextField
                select
                size="small"
                label="Tester le profil"
                value={auth.testRole}
                onChange={(event) => auth.setTestRole(event.target.value)}
                sx={{ minWidth: 260 }}
              >
                <MenuItem value="">Profil réel — Administrateur</MenuItem>
                {me.data.testable_roles
                  .filter((role) => role.code !== me.data.actual_role_code)
                  .map((role) => (
                    <MenuItem key={role.code} value={role.code}>
                      {role.label}
                    </MenuItem>
                  ))}
              </TextField>
              {auth.testRole && (
                <Alert severity="warning">
                  Mode test : {me.data.effective_role_code}. Les profils locaux
                  utilisent le périmètre de démonstration.
                </Alert>
              )}
              <Button disabled={demo.isPending} onClick={() => demo.mutate()}>
                Préparer les données de test
              </Button>
            </Stack>
          )}
          {demo.error && <Alert severity="error">{demo.error.message}</Alert>}
          {demo.isSuccess && (
            <Alert severity="success">
              Données de démonstration prêtes. Vous pouvez changer de profil
              sans modifier votre compte.
            </Alert>
          )}
          {me.data.effective_role_code === 'SUPER_CLIENT' ? (
            <SuperClientWorkspace />
          ) : me.data.effective_role_code === 'CLIENT' ? (
            <ClientWorkspace />
          ) : me.data.permissions.includes('users.manage') ? (
            <>
              <WorkspaceNavigation
                label="Administration"
                items={[
                  { label: 'Utilisateurs', to: '/administration' },
                  {
                    label: 'Référentiels et parcs',
                    to: '/administration/referentiels',
                  },
                  { label: 'Historique', to: '/administration/historique' },
                  { label: 'Exports', to: '/administration/exports' },
                  {
                    label: 'Plan de charges',
                    group: 'Organisation du travail',
                    to: '/administration/planification',
                  },
                  {
                    label: 'Créer une étude',
                    to: '/administration/etudes/nouvelle',
                  },
                  { label: 'Pilotage', to: '/administration/pilotage' },
                  {
                    label: 'Contrôle hebdomadaire',
                    group: 'Organisation du travail',
                    to: '/administration/controle-pointages',
                  },
                  {
                    label: 'Équipe et capacités',
                    group: 'Organisation du travail',
                    to: '/administration/equipe',
                  },
                  {
                    label: 'Simulation par site',
                    to: '/administration/simulation-sites',
                  },
                  {
                    label: 'Aide à l’affectation',
                    group: 'Organisation du travail',
                    to: '/administration/affectation',
                  },
                ]}
              />
              {pathname.endsWith('/documents') ? (
                <Alert severity="error">Accès documentaire non autorisé</Alert>
              ) : (
                <Outlet />
              )}
            </>
          ) : me.data.permissions.includes('planning.manage') ? (
            <LocalWorkspace
              exportAccess={me.data.permissions.includes('exports.read')}
              central={me.data.effective_role_code === 'PILOTE_CENTRAL'}
              teamAccess={me.data.permissions.includes('workforce.manage')}
              key={me.data.effective_role_code}
              projectAccess={me.data.permissions.includes(
                'time_entries.manage',
              )}
            />
          ) : me.data.permissions.includes('time_entries.manage') ? (
            <Stack gap={2}>
              <WorkspaceNavigation
                label="Espace Responsable de projet"
                items={[
                  {
                    label: 'Mes études et pointages',
                    to: '/administration/mes-etudes',
                    active: !pathname.endsWith('/documents'),
                  },
                  { label: 'Documents', to: '/administration/documents' },
                ]}
              />
              {pathname.endsWith('/documents') ? (
                <DocumentWorkspace />
              ) : (
                <ProjectWorkspace />
              )}
            </Stack>
          ) : (
            <Alert severity="info">
              Votre compte est actif. Les fonctions d’administration sont
              réservées à l’administrateur.
            </Alert>
          )}
        </>
      )}
    </div>
  );
}
