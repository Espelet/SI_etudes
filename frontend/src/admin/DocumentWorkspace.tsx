import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DocumentContentEditor } from './DocumentContentEditor';
import { emptyContent, type DocumentContent } from './documentContent';
import { allReferences, useApi, useDownloadApi } from './api';
interface Version {
  id: string;
  status: string;
  revision: string;
  content: DocumentContent;
  decisions: {
    id: string;
    actor_name: string;
    action: string;
    comment: string;
    created_at: string;
  }[];
  allowed_actions: string[];
  version: number;
  title: string;
  description: string;
  change_reason: string;
  created_at: string;
}
interface Document {
  id: string;
  number: string;
  type_id: string;
  type_label: string;
  reserved_at: string;
  released_at: string | null;
  release_reason: string | null;
  can_release: boolean;
  can_edit_draft: boolean;
  can_version: boolean;
  versions: Version[];
}
export function DocumentWorkspace() {
  const downloadApi = useDownloadApi();
  const [content, setContent] = useState<DocumentContent>(emptyContent);
  const [decision, setDecision] = useState<{
    document: Document;
    version: Version;
    action: string;
  } | null>(null);
  const [comment, setComment] = useState('');
  const actionLabels: Record<string, string> = {
    submit: 'Soumettre à validation',
    approve: 'Valider',
    reject: 'Refuser',
    distribute: 'Diffuser',
  };
  const api = useApi(),
    cache = useQueryClient();
  const workflow = useMutation({
    mutationFn: () =>
      api(
        `/documents/${decision?.document.id}/versions/${decision?.version.id}/workflow`,
        {
          method: 'POST',
          body: JSON.stringify({
            action: decision?.action,
            expected_status: decision?.version.status,
            expected_revision: decision?.version.revision,
            expected_decisions: decision?.version.decisions.length,
            comment,
          }),
        },
      ),
    onSuccess: async () => {
      setDecision(null);
      await cache.invalidateQueries({ queryKey: ['documents'] });
    },
  });
  const download = useMutation({
    mutationFn: async ({
      document,
      version,
      format,
    }: {
      document: Document;
      version: Version;
      format: 'pdf' | 'docx';
    }) => {
      const blob = await downloadApi(
        `/documents/${document.id}/versions/${version.id}/export/${format}`,
      );
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = `${document.number}-v${version.version}.${format}`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const me = useQuery({
    queryKey: ['document-access'],
    queryFn: () => api<{ permissions: string[] }>('/users/me'),
  });
  const canRead = me.data?.permissions.includes('documents.read') ?? false;
  const canManage = me.data?.permissions.includes('documents.manage') ?? false;
  const [releasing, setReleasing] = useState<Document | null>(null);
  const [releaseReason, setReleaseReason] = useState('');
  const release = useMutation({
    mutationFn: () =>
      api(`/documents/${releasing?.id}/release`, {
        method: 'POST',
        body: JSON.stringify({ reason: releaseReason }),
      }),
    onSuccess: async () => {
      setReleasing(null);
      await cache.invalidateQueries({ queryKey: ['documents'] });
    },
  });
  const [study, setStudy] = useState('');
  const [editing, setEditing] = useState<{
    document: Document | null;
    draft: boolean;
  } | null>(null);
  const [type, setType] = useState(''),
    [title, setTitle] = useState(''),
    [description, setDescription] = useState('');
  const studies = useQuery({
    queryKey: ['document-studies'],
    enabled: canRead,
    queryFn: async () => {
      const all: { id: string; reference: string; title: string }[] = [];
      let total = 0;
      do {
        const page = await api<{ items: typeof all; total: number }>(
          `/studies?offset=${all.length}&limit=200`,
        );
        all.push(...page.items);
        total = page.total;
        if (!page.items.length) break;
      } while (all.length < total);
      return all;
    },
  });
  const types = useQuery({
    queryKey: ['document-types'],
    enabled: canManage,
    queryFn: () => allReferences(api, 'document-types'),
  });
  const documents = useQuery({
    queryKey: ['documents', study],
    queryFn: () => api<Document[]>(`/studies/${study}/documents`),
    enabled: Boolean(study) && canRead,
  });
  const save = useMutation({
    mutationFn: () => {
      const doc = editing?.document;
      return api(
        doc
          ? editing?.draft
            ? `/documents/${doc.id}/versions/${doc.versions[0].id}/draft`
            : `/documents/${doc.id}/versions`
          : `/studies/${study}/documents`,
        {
          method: editing?.draft ? 'PUT' : 'POST',
          body: JSON.stringify({
            content: {
              ...content,
              operations: content.operations.map((op) => ({
                ...op,
                tools: op.tools.map((t) => t.trim()).filter(Boolean),
              })),
            },
            ...(doc
              ? editing?.draft
                ? { expected_revision: doc.versions[0].revision }
                : { expected_version: doc.versions[0].version }
              : { type_id: type, title, description }),
          }),
        },
      );
    },
    onSuccess: async () => {
      setEditing(null);
      await cache.invalidateQueries({ queryKey: ['documents', study] });
      await cache.invalidateQueries({ queryKey: ['audit'] });
    },
  });
  function open(doc: Document | null, draft = false) {
    save.reset();
    setEditing({ document: doc, draft });
    setType(doc?.type_id ?? '');
    setTitle(doc?.versions[0].title ?? '');
    setDescription(doc?.versions[0].description ?? '');
    setContent(doc?.versions[0].content ?? emptyContent());
  }
  if (!me.data)
    return <Typography>{me.error?.message ?? 'Chargement…'}</Typography>;
  if (!canRead)
    return <Alert severity="error">Accès documentaire non autorisé</Alert>;
  return (
    <Stack gap={3}>
      <Typography variant="h5">Documents d’étude</Typography>
      <Typography>
        Préparer les documents, les télécharger et suivre leur validation par le
        chef de section puis le pilote local.
      </Typography>
      <TextField
        select
        label="Étude"
        value={study}
        onChange={(e) => {
          setStudy(e.target.value);
          setEditing(null);
          save.reset();
        }}
      >
        <MenuItem value="">Choisir une étude</MenuItem>
        {studies.data?.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.reference} — {s.title}
          </MenuItem>
        ))}
      </TextField>
      {[studies.error, types.error, documents.error, download.error]
        .filter(Boolean)
        .map((e, i) => (
          <Alert key={i} severity="error">
            {e?.message}
          </Alert>
        ))}
      {study && canManage && (
        <Button variant="contained" onClick={() => open(null)}>
          Réserver un numéro documentaire
        </Button>
      )}
      {save.isSuccess && (
        <Alert severity="success">Document enregistré et historisé.</Alert>
      )}
      {documents.data?.length === 0 && (
        <Typography>Aucun document réservé pour cette étude.</Typography>
      )}
      {documents.data?.map((d) => (
        <Paper key={d.id} variant="outlined" sx={{ p: 2 }}>
          <Stack gap={1}>
            <Typography variant="h6">
              {d.number} — {d.versions[0].title}
            </Typography>
            <Typography>
              {d.type_label} · Version {d.versions[0].version} · Réservé le{' '}
              {new Date(d.reserved_at).toLocaleString('fr-FR')}
            </Typography>
            <Typography>
              État : {d.versions[0].status ?? 'BROUILLON'}
              {d.versions[0].status === 'SOUMIS_VALIDATION' &&
                (d.versions[0].decisions.some(
                  (dec) => dec.action === 'approve_section',
                )
                  ? ' — Attente du pilote local'
                  : ' — Attente du chef de section')}
            </Typography>
            {d.versions[0].allowed_actions?.map((action) => (
              <Button
                key={action}
                onClick={() => {
                  setDecision({ document: d, version: d.versions[0], action });
                  setComment('');
                  workflow.reset();
                }}
              >
                {actionLabels[action]}
              </Button>
            ))}
            {d.can_edit_draft && canManage && (
              <Button onClick={() => open(d, true)}>
                Modifier le brouillon de {d.number}
              </Button>
            )}
            {d.can_version && canManage && (
              <Button onClick={() => open(d)}>
                Nouvelle version de {d.number}
              </Button>
            )}
            {d.released_at && (
              <Alert severity="info">Numéro libéré — {d.release_reason}</Alert>
            )}
            {d.can_release && canManage && (
              <Button
                onClick={() => {
                  setReleasing(d);
                  setReleaseReason('');
                  release.reset();
                }}
              >
                Libérer {d.number}
              </Button>
            )}
            <details>
              <summary>Historique de {d.number}</summary>
              {d.versions.map((v) => (
                <Stack key={v.id} gap={1} sx={{ my: 2 }}>
                  <Typography>
                    Version {v.version} — {v.title} —{' '}
                    {new Date(v.created_at).toLocaleString('fr-FR')}
                  </Typography>
                  <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                    {v.description}
                  </Typography>
                  <Typography>
                    Motif : {v.change_reason} · État : {v.status ?? 'BROUILLON'}
                  </Typography>
                  <Stack direction="row" gap={1}>
                    {(['pdf', 'docx'] as const).map((format) => (
                      <Button
                        key={format}
                        disabled={download.isPending}
                        onClick={() =>
                          download.mutate({ document: d, version: v, format })
                        }
                      >
                        Télécharger {format.toUpperCase()} v{v.version}
                      </Button>
                    ))}
                  </Stack>
                  {v.decisions?.map((dec) => (
                    <Typography key={dec.id}>
                      {new Date(dec.created_at).toLocaleString('fr-FR')} —{' '}
                      {dec.actor_name} — {dec.action} : {dec.comment}
                    </Typography>
                  ))}
                </Stack>
              ))}
            </details>
          </Stack>
        </Paper>
      ))}
      <Dialog
        open={Boolean(decision)}
        onClose={() => {
          if (!workflow.isPending) setDecision(null);
        }}
      >
        <DialogTitle>
          {decision ? actionLabels[decision.action] : ''}
        </DialogTitle>
        <DialogContent>
          <Stack gap={2} sx={{ pt: 1 }}>
            <Typography>
              {decision?.document.number} — Version {decision?.version.version}
            </Typography>
            <TextField
              multiline
              label="Commentaire de décision"
              required={decision?.action === 'reject'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            {workflow.error && (
              <Alert severity="error">{workflow.error.message}</Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={workflow.isPending}
            onClick={() => setDecision(null)}
          >
            Annuler
          </Button>
          <Button
            disabled={
              workflow.isPending ||
              (decision?.action === 'reject' && !comment.trim())
            }
            onClick={() => workflow.mutate()}
          >
            Confirmer la décision
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(releasing)}
        onClose={() => {
          if (!release.isPending) setReleasing(null);
        }}
      >
        <DialogTitle>Libérer le numéro {releasing?.number}</DialogTitle>
        <DialogContent>
          <Stack gap={2}>
            <Typography>
              Le numéro restera dans l’historique et ne pourra plus recevoir de
              version.
            </Typography>
            <TextField
              required
              label="Motif de libération"
              value={releaseReason}
              onChange={(e) => setReleaseReason(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
            {release.error && (
              <Alert severity="error">{release.error.message}</Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={release.isPending}
            onClick={() => setReleasing(null)}
          >
            Annuler
          </Button>
          <Button
            disabled={release.isPending || !releaseReason.trim()}
            onClick={() => release.mutate()}
          >
            Confirmer la libération
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(editing)}
        onClose={() => {
          if (!save.isPending) setEditing(null);
        }}
        fullWidth
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <DialogTitle>
            {editing?.draft
              ? 'Modifier le brouillon'
              : editing?.document
                ? 'Créer une nouvelle version'
                : 'Réserver un numéro documentaire'}
          </DialogTitle>
          <DialogContent>
            <Stack gap={2} sx={{ pt: 1 }}>
              {!editing?.document && (
                <TextField
                  select
                  required
                  label="Type documentaire"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {types.data
                    ?.filter((t) => t.is_active)
                    .map((t) => (
                      <MenuItem key={t.id} value={t.id}>
                        {t.label}
                      </MenuItem>
                    ))}
                </TextField>
              )}
              {!editing?.document && (
                <>
                  <TextField
                    required
                    label="Titre du document"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    slotProps={{ htmlInput: { maxLength: 240 } }}
                  />
                  <TextField
                    multiline
                    label="Description documentaire"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    slotProps={{ htmlInput: { maxLength: 10000 } }}
                  />
                </>
              )}
              {documents.data && documents.data.length > 0 && (
                <TextField
                  select
                  label="Reprendre le contenu d’un document de cette étude"
                  value=""
                  onChange={(e) => {
                    const source = documents.data.find(
                      (d) => d.id === e.target.value,
                    );
                    if (source)
                      setContent(source.versions[0].content ?? emptyContent());
                  }}
                >
                  <MenuItem value="">Choisir une source</MenuItem>
                  {documents.data
                    .filter((d) => !d.released_at)
                    .map((d) => (
                      <MenuItem key={d.id} value={d.id}>
                        {d.number} — {d.versions[0].title}
                      </MenuItem>
                    ))}
                </TextField>
              )}
              <DocumentContentEditor value={content} onChange={setContent} />
              {save.error && (
                <Alert severity="error">{save.error.message}</Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={save.isPending} onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={
                save.isPending ||
                (!editing?.document && (!type || !title.trim()))
              }
            >
              {editing?.draft ? 'Enregistrer le brouillon' : 'Confirmer'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  );
}
