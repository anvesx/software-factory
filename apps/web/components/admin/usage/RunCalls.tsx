/** One run's calls, oldest first. Prompts hold customer code, so they show as plain text only. */
'use client';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CallRow } from './CallRow';
import { useRunCalls } from './useUsage';

type Props = { runId: string | null; onClose: () => void };

export function RunCalls({ runId, onClose }: Props) {
  const { data, error } = useRunCalls(runId);
  return (
    <Dialog fullWidth maxWidth="md" onClose={onClose} open={runId !== null}>
      <DialogTitle>Calls of this run</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error.message}</Alert>}
          {data?.calls.length === 0 && <Typography>No calls</Typography>}
          {data?.calls.map((call) => (
            <CallRow call={call} key={call.id} />
          ))}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
