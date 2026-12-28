/** Approve a plan or a merge. The value sent is the hash or id of what is on screen. */
'use client';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { useState } from 'react';
import type { RunDetail, RunSummary } from '#contracts/api/console.ts';
import { explain } from '../client';
import { ReviewBody } from './ReviewBody';
import { approve, useDetail } from './useRuns';

type Props = { run: RunSummary | null; onClose: () => void; onDone: () => void };

/** The hash or id of what the run waits on, or null when it waits on nothing to approve. */
function hashShown(detail: RunDetail | undefined): string | null {
  if (detail?.waitingFor === 'plan-approval') return detail.planHash;
  if (detail?.waitingFor === 'merge-approval') return detail.patchId;
  return null;
}

export function ReviewDialog({ run, onClose, onDone }: Props) {
  const { data, error, mutate } = useDetail(run?.id ?? null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const plan = data?.waitingFor === 'plan-approval';
  const value = hashShown(data);

  async function send(detail: RunDetail, shown: string) {
    setBusy(true);
    setProblem(null);
    try {
      await approve(detail.id, plan ? 'approve-plan' : 'approve-merge', shown);
      onDone();
      onClose();
    } catch (failure) {
      setProblem(explain(failure));
      await mutate();
    }
    setBusy(false);
  }

  return (
    <Dialog fullWidth maxWidth="md" onClose={onClose} open={run !== null}>
      <DialogTitle>{run?.title}</DialogTitle>
      <DialogContent>
        {(error || problem) && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {problem ?? error?.message}
          </Alert>
        )}
        {data && <ReviewBody detail={data} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button
          disabled={busy || !value}
          onClick={() => data && value && void send(data, value)}
          variant="contained"
        >
          Approve
        </Button>
      </DialogActions>
    </Dialog>
  );
}
