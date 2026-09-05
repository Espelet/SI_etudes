import {
  Alert,
  Button,
  Box,
  CircularProgress,
  Container,
  Paper,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { getHealth } from '../api/health';

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    retry: false,
  });
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 10 }}>
      <Typography variant="overline" color="primary">
        SMITer
      </Typography>
      <Typography variant="h3" component="h1" gutterBottom>
        SI Études
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Plateforme de gestion et de suivi des études.
      </Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          Bienvenue
        </Typography>
        <Typography sx={{ mb: 3 }}>
          Connectez-vous pour accéder à votre espace.
        </Typography>
        {health.isPending && (
          <Box role="status" sx={{ display: 'flex', gap: 2 }}>
            <CircularProgress size={20} aria-label="Vérification" />{' '}
            Vérification du service…
          </Box>
        )}
        {health.isSuccess && (
          <Alert severity="success">Connexion au service établie.</Alert>
        )}
        {health.isError && (
          <Alert severity="error">
            Service indisponible. Réessayez ultérieurement.
          </Alert>
        )}
        <Button href="/administration" variant="contained" sx={{ mt: 3 }}>
          Accéder à mon espace
        </Button>
      </Paper>
    </Container>
  );
}
