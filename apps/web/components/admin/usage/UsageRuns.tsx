/** The period's runs. Opening a row asks for that run's calls. */
'use client';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { UsageView } from '#contracts/api/usage.ts';
import { usePage } from '../Pager';
import { costText } from './format';

type Props = { runs: UsageView['runs']; onOpen: (runId: string) => void };
const HEAD = ['Ticket', 'Repo', 'State', 'Started', 'Attempts', 'Cost'];

export function UsageRuns({ runs, onOpen }: Props) {
  const { shown, pager } = usePage(runs);
  return (
    <>
      <Table size="small">
        <TableHead>
          <TableRow>
            {HEAD.map((name) => (
              <TableCell key={name}>{name}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {shown.map((run) => (
            <TableRow
              hover
              key={run.runId}
              onClick={() => onOpen(run.runId)}
              sx={{ cursor: 'pointer' }}
            >
              <TableCell>{run.ticketId}</TableCell>
              <TableCell>{run.repo}</TableCell>
              <TableCell>{run.state}</TableCell>
              <TableCell>{new Date(run.startedAt).toLocaleString()}</TableCell>
              <TableCell>{run.attempts}</TableCell>
              <TableCell>{costText(run)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pager}
    </>
  );
}
