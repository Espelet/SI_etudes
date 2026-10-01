/** Show the unknown-route state and a route back to the service. */
import { Container, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Container sx={{ py: 8 }}>
      <Typography variant="h4" component="h1">
        Page introuvable
      </Typography>
      <Link component={RouterLink} to="/">
        Revenir à l’accueil
      </Link>
    </Container>
  );
}
