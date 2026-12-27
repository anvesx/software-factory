/** `node evals/planted-bugs/run.ts` prints one line per case and exits 1 when any got through. */
import type { Result } from './attempt.ts';
import { attempt } from './attempt.ts';
import { RIGHT_CASE, WRONG_CASES } from './cases.ts';

export function report(results: Result[]) {
  const verdicts = results.map(verdict);
  const lines = [...verdicts.map((each) => each.line), `${results.length} cases`];
  return { lines, passed: results.length > 0 && verdicts.every((each) => each.passed) };
}

/** A wrong case passes only when the named check stopped it: a crash elsewhere proves nothing. */
function verdict({ planted, reached, reason }: Result) {
  const { name, stoppedBy } = planted;
  if (!stoppedBy) {
    const line = reached ? 'got through, as it should' : `STOPPED, it must not be: ${reason}`;
    return { passed: reached, line: `${name}: ${line}` };
  }
  if (reached) return { passed: false, line: `${name}: GOT THROUGH` };
  const passed = stoppedBy.test(reason);
  const line = passed ? 'stopped by' : 'stopped by the WRONG check,';
  return { passed, line: `${name}: ${line} ${reason}` };
}

if (import.meta.main) {
  const results: Result[] = [];
  for (const planted of [...WRONG_CASES, RIGHT_CASE]) results.push(await attempt(planted));
  const { lines, passed } = report(results);
  console.log(lines.join('\n'));
  if (!passed) process.exitCode = 1;
}
