/** Confirms the stop or start, with an optional note. */
'use client';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import type { useFactorySwitch } from './useFactorySwitch';

export function FactoryDialog({ factory }: { factory: ReturnType<typeof useFactorySwitch> }) {
  const { asking, busy, confirm, note, setAsking, setNote, stopped } = factory;
  return (
    <Dialog fullWidth onClose={() => setAsking(false)} open={asking}>
      <DialogTitle>{stopped ? 'Start the factory?' : 'Stop the factory?'}</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {stopped
            ? 'Agents start working again.'
            : 'Work already sent to Gemini still finishes and is billed.'}
        </DialogContentText>
        <TextField
          fullWidth
          label="Note (optional)"
          onChange={(event) => setNote(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 500 } }}
          sx={{ mt: 2 }}
          value={note}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setAsking(false)}>Cancel</Button>
        <Button disabled={busy} onClick={confirm}>
          Confirm
        </Button>
      </DialogActions>
    </Dialog>
  );
}
