/** One person. Your own admin role and active switch are locked, with the reason. */
'use client';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import type { ReactElement } from 'react';
import type { ChangeBody } from '#contracts/api/people.ts';
import { RoleSelect } from './RoleSelect';
import type { Row } from './usePeople';

type Props = {
  person: Row;
  busy: boolean;
  onChange: (person: Row, body: ChangeBody) => void;
  onHistory: (id: string) => void;
};
const SELF = 'You cannot change your own admin role or deactivate yourself.';

export function PeopleRow({ person, busy, onChange, onHistory }: Props) {
  return (
    <TableRow>
      <TableCell>
        {person.name ?? person.email}
        <br />
        {person.name && person.email}
      </TableCell>
      <TableCell>
        <Locked person={person}>
          <RoleSelect
            disabled={busy || locked(person)}
            label={`Role of ${person.email}`}
            onChange={(role) => onChange(person, { role })}
            value={person.role}
          />
        </Locked>
      </TableCell>
      <TableCell>
        <Locked person={person}>
          <Switch
            checked={person.active}
            disabled={busy || locked(person)}
            onChange={(_, active) => onChange(person, { active })}
            slotProps={{ input: { 'aria-label': `Active: ${person.email}` } }}
          />
        </Locked>
      </TableCell>
      <TableCell>
        {person.lastSignInAt ? new Date(person.lastSignInAt).toLocaleString() : 'Never'}
      </TableCell>
      <TableCell>
        <Button onClick={() => onHistory(person.id)} size="small">
          History
        </Button>
      </TableCell>
    </TableRow>
  );
}

function locked(person: Row) {
  return person.you && person.role === 'admin';
}

function Locked({ person, children }: { person: Row; children: ReactElement }) {
  return (
    <Tooltip title={locked(person) ? SELF : ''}>
      <span>{children}</span>
    </Tooltip>
  );
}
