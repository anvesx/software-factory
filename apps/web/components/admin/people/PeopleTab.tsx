/** People tab: list, invite, change role, deactivate, and one person's history. */
'use client';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/connectors/ConfirmDialog';
import { HistoryDrawer } from './HistoryDrawer';
import { InviteDialog } from './InviteDialog';
import { PeopleTable } from './PeopleTable';
import { usePeople } from './usePeople';
import { usePeopleActions } from './usePeopleActions';

export function PeopleTab() {
  const { data, error, mutate } = usePeople();
  const actions = usePeopleActions(() => mutate());
  const [inviting, setInviting] = useState(false);
  const [history, setHistory] = useState<string | null>(null);
  const { pending } = actions;
  const what = pending?.body.active === false ? 'Deactivate' : 'Make an admin:';
  return (
    <Stack spacing={2}>
      <Button onClick={() => setInviting(true)} sx={{ alignSelf: 'start' }} variant="contained">
        Invite
      </Button>
      {(error || actions.error) && (
        <Alert severity="error">{actions.error ?? error?.message}</Alert>
      )}
      {data && (
        <PeopleTable
          busy={actions.busy}
          onChange={actions.ask}
          onHistory={setHistory}
          people={data.people}
        />
      )}
      <InviteDialog
        onClose={() => setInviting(false)}
        onInvited={() => void mutate()}
        open={inviting}
      />
      <HistoryDrawer id={history} onClose={() => setHistory(null)} />
      <ConfirmDialog
        onCancel={actions.cancel}
        onConfirm={() => pending && void actions.send(pending.person, pending.body)}
        open={pending !== null}
        text={`${what} ${pending?.person.email ?? ''}?`}
        title="Are you sure?"
      />
    </Stack>
  );
}
