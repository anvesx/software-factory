/** Prints what the gates found and sets the exit code. */
import type { GateReport } from './gates/types.ts';

export function report(reports: GateReport[]): void {
  reports.forEach(print);
  if (!reports.every(passed)) process.exitCode = 1;
}

function print(report: GateReport): void {
  console.log(`${passed(report) ? 'pass' : 'FAIL'}  ${report.name} (${report.checked} checked)`);
  for (const problem of report.problems) console.log(`      ${problem}`);
}

/** A check that looked at nothing has not passed. */
function passed({ problems, checked }: GateReport): boolean {
  return problems.length === 0 && checked > 0;
}
