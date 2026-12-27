/** The one check every ticket must pass. `pnpm gate V1-004` checks a ticket, `pnpm gate` the repo.
 * `--room` skips `*.machine.test.ts`: those need the network, Postgres or their own lock. */
import { spawnSync } from 'node:child_process';
import { checkImports } from './gates/imports/imports.ts';
import { checkFileSize } from './gates/size/file-size.ts';
import { checkFolderSize } from './gates/size/folder-size.ts';
import { checkStepdown } from './gates/stepdown/stepdown.ts';
import { checkTicketPaths } from './gates/ticket-paths.ts';
import type { GateReport } from './gates/types.ts';
import { changedSince, sourceFiles, ticketPaths } from './repo.ts';

const inRoom = process.argv.includes('--room');
const ticketId = process.argv.slice(2).find((word) => !word.startsWith('--'));

const reports = [...fileReports(), ...ticketReports(), ...scriptReports()];
reports.forEach(print);
process.exitCode = reports.every(passed) ? 0 : 1;

function fileReports(): GateReport[] {
  const files = sourceFiles();
  return [checkFileSize, checkFolderSize, checkStepdown, checkImports].map((check) => check(files));
}

function ticketReports(): GateReport[] {
  return ticketId ? [checkTicketPaths(changedSince('main'), ticketPaths(ticketId))] : [];
}

function scriptReports(): GateReport[] {
  return ['types', 'lint', 'unused', inRoom ? 'test:room' : 'test'].map(runScript);
}

function runScript(name: string): GateReport {
  const run = spawnSync('pnpm', ['--silent', name], { encoding: 'utf8' });
  const output = `${run.stdout}${run.stderr}`.trim().split('\n').slice(-40).join('\n');
  return { name, checked: 1, problems: run.status === 0 ? [] : [output] };
}

function print(report: GateReport): void {
  console.log(`${passed(report) ? 'pass' : 'FAIL'}  ${report.name} (${report.checked} checked)`);
  for (const problem of report.problems) console.log(`      ${problem}`);
}

/** A check that looked at nothing has not passed. */
function passed(report: GateReport): boolean {
  return report.problems.length === 0 && report.checked > 0;
}
