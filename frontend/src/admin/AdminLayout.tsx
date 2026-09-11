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
import { Outlet, Link, useLocation } from 'react-router-dom';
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
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="overline">SMITer · SI Études</Typography>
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
            <Stack direction="row" alignItems="center" gap={2} sx={{ mb: 3 }}>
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
          {me.data.permissions.includes('users.manage') ? (
            <>
              <Stack
                component="nav"
                aria-label="Administration"
                direction="row"
                gap={1}
                sx={{ mb: 4, flexWrap: 'wrap' }}
              >
                <Button component={Link} to="/administration">
                  Utilisateurs
                </Button>
                <Button component={Link} to="/administration/referentiels">
                  Référentiels et parcs
                </Button>
                <Button component={Link} to="/administration/historique">
                  Historique
                </Button>
                <Button component={Link} to="/administration/exports">
                  Exports
                </Button>
                <Button component={Link} to="/administration/planification">
                  Plan de charges
                </Button>
                <Button component={Link} to="/administration/etudes/nouvelle">
                  Créer une étude
                </Button>
                <Button component={Link} to="/administration/pilotage">
                  Pilotage
                </Button>
                <Button
                  component={Link}
                  to="/administration/controle-pointages"
                >
                  Contrôle hebdomadaire
                </Button>
                <Button component={Link} to="/administration/equipe">
                  Équipe et capacités
                </Button>

                <Button component={Link} to="/administration/simulation-sites">
                  Simulation par site
                </Button>
                <Button component={Link} to="/administration/affectation">
                  Aide à l’affectation
                </Button>
              </Stack>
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
              <Stack direction="row">
                <Button component={Link} to="/administration/mes-etudes">
                  Mes études et pointages
                </Button>
                <Button component={Link} to="/administration/documents">
                  Documents
                </Button>
              </Stack>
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
    </Container>
  );
}
