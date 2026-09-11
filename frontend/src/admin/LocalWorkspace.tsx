import { SiteAssignmentWorkspace } from './SiteAssignmentWorkspace';
import { ExportWorkspace } from './ExportWorkspace';
import { DocumentWorkspace } from './DocumentWorkspace';
import { ProjectWorkspace } from './ProjectWorkspace';
import { WeeklyReviewWorkspace } from './WeeklyReviewWorkspace';
import { Alert, Button, Stack } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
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
  return (
    <Stack gap={3}>
      <Stack
        direction="row"
        component="nav"
        aria-label={central ? 'Pilotage central' : 'Pilotage local'}
        gap={2}
        sx={{ flexWrap: 'wrap' }}
      >
        <Button component={Link} to="/administration/etudes/nouvelle">
          Créer une étude
        </Button>
        {projectAccess && (
          <Button component={Link} to="/administration/mes-etudes">
            Mes études et pointages
          </Button>
        )}
        <Button component={Link} to="/administration/pilotage">
          Pilotage
        </Button>
        {!central && (
          <Button component={Link} to="/administration/planification">
            Plan de charges
          </Button>
        )}
        {exportAccess && (
          <Button component={Link} to="/administration/exports">
            Exports
          </Button>
        )}
        {!central && (
          <Button component={Link} to="/administration/controle-pointages">
            Contrôle hebdomadaire
          </Button>
        )}
        {teamAccess && !central && (
          <Button component={Link} to="/administration/equipe">
            Équipe et capacités
          </Button>
        )}
        {!central && (
          <Button component={Link} to="/administration/documents">
            Documents
          </Button>
        )}
        {central && (
          <Button component={Link} to="/administration/simulation-sites">
            Simulation par site
          </Button>
        )}
        {!central && (
          <Button component={Link} to="/administration/affectation">
            Aide à l’affectation
          </Button>
        )}
      </Stack>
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
          key={pathname}
          mode={pathname.endsWith('/planification') ? 'plan' : 'overview'}
        />
      )}
    </Stack>
  );
}
