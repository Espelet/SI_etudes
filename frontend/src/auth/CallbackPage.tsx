/**
 * Complete the OIDC redirect and report callback failures without exposing token
 * details.
 */
import { useEffect, useState } from 'react';
import { Alert, Container, Typography } from '@mui/material';
import type { User, UserManager } from 'oidc-client-ts';
import { useAuth } from './context';

let callbackTask: Promise<User> | undefined;
function finishSignIn(manager: UserManager) {
  callbackTask ??= manager.signinRedirectCallback();
  return callbackTask;
}
export function CallbackPage() {
  const { manager, ready } = useAuth();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (manager)
      void finishSignIn(manager)
        .then(() => window.location.replace('/administration'))
        .catch(() => setError(true));
  }, [manager]);
  return (
    <Container sx={{ py: 8 }}>
      {error || (ready && !manager) ? (
        <Alert severity="error">
          Connexion impossible. <a href="/administration">Recommencer</a>
        </Alert>
      ) : (
        <Typography role="status">Connexion en cours…</Typography>
      )}
    </Container>
  );
}
