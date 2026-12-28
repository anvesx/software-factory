/** The people list. Your own admin row cannot be demoted or turned off, and says why. */
'use client';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { ChangeBody } from '#contracts/api/people.ts';
import { usePage } from '../Pager';
import { PeopleRow } from './PeopleRow';
import type { Row } from './usePeople';

type Props = {
  people: Row[];
  busy: boolean;
  onChange: (person: Row, body: ChangeBody) => void;
  onHistory: (id: string) => void;
};

export function PeopleTable({ people, busy, onChange, onHistory }: Props) {
  const { shown, pager } = usePage(people);
  return (
    <>
      <Table size="small">
        <TableHead>
          <TableRow>
            {['Person', 'Role', 'Active', 'Last sign-in', ''].map((name) => (
              <TableCell key={name}>{name}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {shown.map((person) => (
            <PeopleRow
              busy={busy}
              key={person.id}
              onChange={onChange}
              onHistory={onHistory}
              person={person}
            />
          ))}
        </TableBody>
      </Table>
      {pager}
    </>
  );
}
