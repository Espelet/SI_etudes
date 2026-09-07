import { useState } from 'react';
import {
  Alert,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useDownloadApi } from './api';

export function ExportActions({ params }: { params: Record<string, string> }) {
  const api = useDownloadApi();
  const [kind, setKind] = useState('archive');
  const download = useMutation({
    mutationFn: async (filtered: boolean) => {
      const query = filtered
        ? new URLSearchParams(
            Object.entries(params).filter(([, v]) => v),
          ).toString()
        : '';
      const blob = await api(`/exports/${kind}?${query}`);
      const url = URL.createObjectURL(blob),
        link = document.createElement('a');
      link.href = url;
      link.download = kind === 'archive' ? 'export.zip' : `${kind}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  return (
    <Stack gap={1}>
      <Typography variant="h6">Exporter les données</Typography>
      <Stack direction="row" gap={1}>
        <TextField
          select
          label="Format d’export"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          disabled={download.isPending}
        >
          <MenuItem value="archive">Archive complète ZIP</MenuItem>
          <MenuItem value="etudes">Études CSV</MenuItem>
          <MenuItem value="utilisateurs">Utilisateurs CSV</MenuItem>
          <MenuItem value="pointage">Pointages CSV</MenuItem>
        </TextField>
        <Button
          disabled={download.isPending}
          onClick={() => download.mutate(false)}
        >
          Exporter tout mon périmètre
        </Button>
        <Button
          disabled={download.isPending}
          onClick={() => download.mutate(true)}
        >
          Exporter avec les filtres
        </Button>
      </Stack>
      <Typography>
        Les CSV détaillent les données sources, y compris les études terminées
        et utilisateurs inactifs. La période sélectionne les études ; leurs
        pointages sont exportés avec tout leur historique. Les restrictions
        documentaires de votre profil restent appliquées.
      </Typography>
      {download.error && (
        <Alert severity="error">{download.error.message}</Alert>
      )}
    </Stack>
  );
}
