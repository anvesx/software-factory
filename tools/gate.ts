/** The one check every ticket must pass. `pnpm gate V1-004` checks a ticket, `pnpm gate` the repo.
 * `--room` skips `*.machine.test.ts`: those need the network, Postgres or their own lock. */
import { spawnSync } from 'node:child_process';
import { checkFileSize } from './gates/file-size.ts';
import { checkImports } from './gates/imports.ts';
import { checkTicketPaths } from './gates/ticket-paths.ts';
import type { GateReport } from './gates/types.ts';
import { changedSince, sourceFiles, ticketPaths } from './repo.ts';

function runScript(name: string): GateReport {
  const run = spawnSync('pnpm', ['--silent', name], { encoding: 'utf8' });
  const output = `${run.stdout}${run.stderr}`.trim().split('\n').slice(-40).join('\n');
  return { name, checked: 1, problems: run.status === 0 ? [] : [output] };
}

const inRoom = process.argv.includes('--room');
const ticketId = process.argv.slice(2).find((word) => !word.startsWith('--'));
const files = sourceFiles();
const reports = [checkFileSize(files), checkImports(files)];
if (ticketId) reports.push(checkTicketPaths(changedSince('main'), ticketPaths(ticketId)));
reports.push(...['types', 'lint', inRoom ? 'test:room' : 'test'].map(runScript));

for (const report of reports) {
  const ok = report.problems.length === 0 && report.checked > 0;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${report.name} (${report.checked} checked)`);
  for (const problem of report.problems) console.log(`      ${problem}`);
  if (!ok) process.exitCode = 1;
}
