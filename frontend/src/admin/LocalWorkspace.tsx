import { Button, Stack } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import { ReportWorkspace } from './ReportWorkspace';
import { WorkforceWorkspace } from './WorkforceWorkspace';
import { AssignmentWorkspace } from './AssignmentWorkspace';
export function LocalWorkspace() {
  const { pathname } = useLocation();
  return (
    <Stack gap={3}>
      <Stack
        direction="row"
        component="nav"
        aria-label="Pilotage local"
        gap={2}
      >
        <Button component={Link} to="/administration/pilotage">
          Pilotage
        </Button>
        <Button component={Link} to="/administration/planification">
          Plan de charges
        </Button>
        <Button component={Link} to="/administration/equipe">
          Équipe et capacités
        </Button>
        <Button component={Link} to="/administration/affectation">
          Aide à l’affectation
        </Button>
      </Stack>
      {pathname.endsWith('/affectation') ? (
        <AssignmentWorkspace />
      ) : pathname.endsWith('/equipe') ? (
        <WorkforceWorkspace />
      ) : (
        <ReportWorkspace
          key={pathname}
          mode={pathname.endsWith('/planification') ? 'plan' : 'overview'}
        />
      )}
    </Stack>
  );
}
