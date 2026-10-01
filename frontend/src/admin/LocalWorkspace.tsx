/**
 * Organize local pilot and section-chief views using their distinct effective
 * permissions.
 */
import { WorkspaceNavigation } from '../design-system/WorkspaceNavigation';
import { SiteAssignmentWorkspace } from './SiteAssignmentWorkspace';
import { ExportWorkspace } from './ExportWorkspace';
import { DocumentWorkspace } from './DocumentWorkspace';
import { ProjectWorkspace } from './ProjectWorkspace';
import { WeeklyReviewWorkspace } from './WeeklyReviewWorkspace';
import { Alert, Stack } from '@mui/material';
import { Navigate, useLocation } from 'react-router-dom';
import { ReportWorkspace } from './ReportWorkspace';
import { WorkforceWorkspace } from './WorkforceWorkspace';
import { StudyForm } from './StudyForm';
import { AssignmentWorkspace } from './AssignmentWorkspace';
export function LocalWorkspace({
  projectAccess = false,
  teamAccess = false,
  central = false,
  exportAccess = false,
}: {
  projectAccess?: boolean;
  teamAccess?: boolean;
  central?: boolean;
  exportAccess?: boolean;
}) {
  const { pathname } = useLocation();
  if (pathname.endsWith('/demandes-clients'))
    return <Navigate to="/administration/pilotage" replace />;
  return (
    <Stack gap={3}>
      <WorkspaceNavigation
        label={central ? 'Pilotage central' : 'Pilotage local'}
        items={[
          { label: 'Créer une étude', to: '/administration/etudes/nouvelle' },
          ...(projectAccess
            ? [
                {
                  label: 'Mes études et pointages',
                  to: '/administration/mes-etudes',
                },
              ]
            : []),
          {
            label: 'Pilotage',
            to: '/administration/pilotage',
            active:
              pathname === '/administration' || pathname.endsWith('/pilotage'),
          },
          ...(!central
            ? [
                {
                  label: 'Plan de charges',
                  group: 'Organisation du travail',
                  to: '/administration/planification',
                },
              ]
            : []),
          ...(exportAccess
            ? [{ label: 'Exports', to: '/administration/exports' }]
            : []),
          ...(!central
            ? [
                {
                  label: 'Contrôle hebdomadaire',
                  group: 'Organisation du travail',
                  to: '/administration/controle-pointages',
                },
              ]
            : []),
          ...(teamAccess && !central
            ? [
                {
                  label: 'Équipe et capacités',
                  group: 'Organisation du travail',
                  to: '/administration/equipe',
                },
              ]
            : []),
          ...(!central
            ? [{ label: 'Documents', to: '/administration/documents' }]
            : []),
          ...(central
            ? [
                {
                  label: 'Simulation par site',
                  to: '/administration/simulation-sites',
                },
              ]
            : [
                {
                  label: 'Aide à l’affectation',
                  group: 'Organisation du travail',
                  to: '/administration/affectation',
                },
              ]),
        ]}
      />
      {pathname.endsWith('/exports') ? (
        <ExportWorkspace />
      ) : pathname.endsWith('/simulation-sites') ? (
        central ? (
          <SiteAssignmentWorkspace />
        ) : (
          <Alert severity="error">Accès non autorisé</Alert>
        )
      ) : central &&
        ['/controle-pointages', '/equipe', '/affectation'].some((path) =>
          pathname.endsWith(path),
        ) ? (
        <Alert severity="error">Accès non autorisé</Alert>
      ) : pathname.endsWith('/documents') ? (
        central ? (
          <Alert severity="error">Accès documentaire non autorisé</Alert>
        ) : (
          <DocumentWorkspace />
        )
      ) : projectAccess && pathname.endsWith('/mes-etudes') ? (
        <ProjectWorkspace />
      ) : pathname.endsWith('/controle-pointages') ? (
        <WeeklyReviewWorkspace />
      ) : pathname.endsWith('/etudes/nouvelle') ? (
        <StudyForm />
      ) : pathname.endsWith('/affectation') ? (
        <AssignmentWorkspace />
      ) : pathname.endsWith('/equipe') ? (
        teamAccess ? (
          <WorkforceWorkspace />
        ) : (
          <Alert severity="error">Accès non autorisé</Alert>
        )
      ) : (
        <ReportWorkspace
          central={central}
          key={pathname.endsWith('/planification') ? 'plan' : 'overview'}
          mode={pathname.endsWith('/planification') ? 'plan' : 'overview'}
        />
      )}
    </Stack>
  );
}
