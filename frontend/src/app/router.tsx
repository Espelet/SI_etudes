import { createBrowserRouter, Outlet } from 'react-router-dom';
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
import { AssignmentWorkspace } from '../admin/AssignmentWorkspace';

export const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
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
          { path: 'referentiels', element: <ReferencePage /> },
          { path: 'historique', element: <AuditPage /> },
          { path: 'planification', element: <ReportWorkspace /> },
          { path: 'pilotage', element: <ReportWorkspace mode="overview" /> },
          { path: 'equipe', element: <WorkforceWorkspace /> },
          { path: 'affectation', element: <AssignmentWorkspace /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
