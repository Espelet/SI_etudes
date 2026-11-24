/**
 * Declare public and authenticated application routes without duplicating workspace
 * implementations.
 */
import { SiteFrame } from '../design-system/SiteFrame';
import { DocumentWorkspace } from '../admin/DocumentWorkspace';
import { ExportWorkspace } from '../admin/ExportWorkspace';
import { ProjectWorkspace } from '../admin/ProjectWorkspace';
import { WeeklyReviewWorkspace } from '../admin/WeeklyReviewWorkspace';
import { createBrowserRouter, Outlet, Navigate } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AuthProvider } from '../auth/AuthProvider';
import { CallbackPage } from '../auth/CallbackPage';
import { AdminLayout } from '../admin/AdminLayout';
import { UserPage } from '../admin/UserPage';
import { ReferencePage } from '../admin/ReferencePage';
import { AuditPage } from '../admin/AuditPage';
import { ReportWorkspace } from '../admin/ReportWorkspace';
import { WorkforceWorkspace } from '../admin/WorkforceWorkspace';
import { StudyForm } from '../admin/StudyForm';
import { SiteAssignmentWorkspace } from '../admin/SiteAssignmentWorkspace';
import { AssignmentWorkspace } from '../admin/AssignmentWorkspace';

export const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <SiteFrame>
          <Outlet />
        </SiteFrame>
      </AuthProvider>
    ),
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/auth/callback', element: <CallbackPage /> },
      {
        path: '/administration',
        element: <AdminLayout />,
        children: [
          { index: true, element: <UserPage /> },
          {
            path: 'demandes-clients',
            element: <Navigate to="/administration/pilotage" replace />,
          },
          { path: 'referentiels', element: <ReferencePage /> },
          { path: 'historique', element: <AuditPage /> },
          { path: 'exports', element: <ExportWorkspace /> },
          { path: 'planification', element: <ReportWorkspace /> },
          { path: 'pilotage', element: <ReportWorkspace mode="overview" /> },
          { path: 'equipe', element: <WorkforceWorkspace /> },
          { path: 'etudes/nouvelle', element: <StudyForm /> },
          { path: 'mes-etudes', element: <ProjectWorkspace /> },
          { path: 'controle-pointages', element: <WeeklyReviewWorkspace /> },
          { path: 'documents', element: <DocumentWorkspace /> },
          { path: 'simulation-sites', element: <SiteAssignmentWorkspace /> },
          { path: 'affectation', element: <AssignmentWorkspace /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
