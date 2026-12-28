/** Stop asks first and takes an optional note of at most 500 characters. */
'use client';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { useState } from 'react';

type Props = { open: boolean; onCancel: () => void; onStop: (note: string) => void };

export function StopDialog({ open, onCancel, onStop }: Props) {
  const [note, setNote] = useState('');
  return (
    <Dialog fullWidth onClose={onCancel} open={open}>
      <DialogTitle>Stop this run?</DialogTitle>
      <DialogContent>
        <DialogContentText>A stopped run cannot be started again.</DialogContentText>
        <TextField
          fullWidth
          label="Note (optional)"
          multiline
          onChange={(event) => setNote(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 500 } }}
          sx={{ mt: 2 }}
          value={note}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          color="error"
          onClick={() => {
            onStop(note);
            setNote('');
          }}
        >
          Stop
        </Button>
      </DialogActions>
    </Dialog>
  );
}
