/** Invite one person with a role. The server's sentence shows inside the dialog. */
'use client';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import type { Role } from '#contracts/api/console.ts';
import { explain } from '../client';
import { RoleSelect } from './RoleSelect';
import { invite } from './usePeople';

type Props = { open: boolean; onClose: () => void; onInvited: () => void };

export function InviteDialog({ open, onClose, onInvited }: Props) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('viewer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await invite(email, role);
      setEmail('');
      onInvited();
      onClose();
    } catch (failure) {
      setError(explain(failure));
    }
    setBusy(false);
  }

  return (
    <Dialog fullWidth onClose={onClose} open={open}>
      <DialogTitle>Invite a person</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Email"
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
          />
          <RoleSelect label="Role" onChange={setRole} value={role} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button disabled={busy || !email.trim()} onClick={send} variant="contained">
          Invite
        </Button>
      </DialogActions>
    </Dialog>
  );
}
