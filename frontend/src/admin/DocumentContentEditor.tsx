/** Edit structured document sections while preserving their typed generation format. */
import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import type { DocumentContent, Operation } from './documentContent';
export function DocumentContentEditor({
  value,
  onChange,
}: {
  value: DocumentContent;
  onChange: (value: DocumentContent) => void;
}) {
  function operation(index: number, update: Partial<Operation>) {
    onChange({
      ...value,
      operations: value.operations.map((op, i) =>
        i === index ? { ...op, ...update } : op,
      ),
    });
  }
  return (
    <Stack gap={2}>
      <Typography variant="h6">Contenu technique</Typography>
      {(['purpose', 'safety_instructions', 'conclusion'] as const).map(
        (field) => (
          <TextField
            key={field}
            multiline
            label={
              {
                purpose: 'Objet et périmètre',
                safety_instructions: 'Consignes de sécurité',
                conclusion: 'Conclusion / dispositions particulières',
              }[field]
            }
            value={value[field]}
            onChange={(e) => onChange({ ...value, [field]: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
          />
        ),
      )}
      {value.operations.map((op, i) => (
        <Paper key={i} variant="outlined" sx={{ p: 2 }}>
          <Stack gap={2}>
            <Typography>Opération {i + 1}</Typography>
            <TextField
              label={`Titre opération ${i + 1}`}
              value={op.title}
              onChange={(e) => operation(i, { title: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 240 } }}
            />
            <TextField
              multiline
              label={`Instructions opération ${i + 1}`}
              value={op.instructions}
              onChange={(e) => operation(i, { instructions: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 10000 } }}
            />
            <TextField
              multiline
              label={`Outillages opération ${i + 1} (un par ligne)`}
              value={op.tools.join('\n')}
              onChange={(e) =>
                operation(i, { tools: e.target.value.split('\n') })
              }
            />
            {op.controls.map((control, j) => (
              <Stack key={j} gap={1}>
                {(
                  [
                    'characteristic',
                    'expected_value',
                    'tolerance',
                    'method',
                  ] as const
                ).map((field) => (
                  <TextField
                    key={field}
                    label={`${{ characteristic: 'Caractéristique', expected_value: 'Valeur attendue', tolerance: 'Tolérance', method: 'Méthode' }[field]} ${i + 1}.${j + 1}`}
                    value={control[field]}
                    onChange={(e) =>
                      operation(i, {
                        controls: op.controls.map((c, k) =>
                          k === j ? { ...c, [field]: e.target.value } : c,
                        ),
                      })
                    }
                    slotProps={{
                      htmlInput: { maxLength: field === 'method' ? 1000 : 500 },
                    }}
                  />
                ))}
                <Button
                  onClick={() =>
                    operation(i, {
                      controls: op.controls.filter((_, k) => k !== j),
                    })
                  }
                >
                  Retirer le contrôle {i + 1}.{j + 1}
                </Button>
              </Stack>
            ))}
            <Button
              disabled={op.controls.length >= 100}
              onClick={() =>
                operation(i, {
                  controls: [
                    ...op.controls,
                    {
                      characteristic: '',
                      expected_value: '',
                      tolerance: '',
                      method: '',
                    },
                  ],
                })
              }
            >
              Ajouter un contrôle à l’opération {i + 1}
            </Button>
            <Button
              onClick={() =>
                onChange({
                  ...value,
                  operations: value.operations.filter((_, k) => k !== i),
                })
              }
            >
              Retirer l’opération {i + 1}
            </Button>
          </Stack>
        </Paper>
      ))}
      <Button
        disabled={value.operations.length >= 100}
        onClick={() =>
          onChange({
            ...value,
            operations: [
              ...value.operations,
              { title: '', instructions: '', tools: [], controls: [] },
            ],
          })
        }
      >
        Ajouter une opération
      </Button>
    </Stack>
  );
}
