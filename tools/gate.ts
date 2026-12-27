/** The one check every ticket must pass. `pnpm gate V1-004` checks a ticket, `pnpm gate` the repo.
 * `--room` skips `*.machine.test.ts`: those need the network, Postgres or their own lock. */
import { spawnSync } from 'node:child_process';
import { checkTicketPaths } from './gates/ticket-paths.ts';
import type { GateReport } from './gates/types.ts';
import { changedSince, ticketPaths } from './repo.ts';
import { report } from './report.ts';

const RULES = ['shape', 'types', 'lint', 'imports', 'unused', 'copies', 'migrations'];
const inRoom = process.argv.includes('--room');
const ticketId = process.argv.slice(2).find((word) => !word.startsWith('--'));

report([...ticketReports(), ...[...RULES, inRoom ? 'test:room' : 'test'].map(runScript)]);

function ticketReports(): GateReport[] {
  return ticketId ? [checkTicketPaths(changedSince('main'), ticketPaths(ticketId))] : [];
}

function runScript(name: string): GateReport {
  const run = spawnSync('pnpm', ['--silent', name], { encoding: 'utf8' });
  const output = `${run.stdout}${run.stderr}`.trim().split('\n').slice(-40).join('\n');
  return { name, checked: 1, problems: run.status === 0 ? [] : [output] };
}
