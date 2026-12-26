/** Reads the runner's output: how each test ended, and whether a failed one crashed. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Outcome } from './run-tests.ts';

const reportOf = (pattern: string, name: string) =>
  new RegExp(`^${pattern.replace('{name}', () => name)}$`);

const depth = (line: string) => line.length - line.trimStart().length;

export function resultOf(name: string, output: string, repo: RepoProfile): Outcome['result'] {
  const lines = output.split('\n').map((line) => line.trim());
  const reported = (pattern: string) => {
    const line = reportOf(pattern, RegExp.escape(name));
    return lines.some((each) => line.test(each));
  };
  if (reported(repo.failedLine)) return 'failed';
  return reported(repo.passedLine) ? 'passed' : 'not-run';
}

/** A failed test crashed when any report of its failure lacks the asserted line. */
export function crashed(name: string, output: string, repo: RepoProfile): boolean {
  const lines = output.split('\n');
  const own = reportOf(repo.failedLine, RegExp.escape(name));
  const any = [repo.failedLine, repo.passedLine].map((pattern) => reportOf(pattern, '.*'));
  return lines.some((line, at) => {
    if (!own.test(line.trim())) return false;
    const rest = lines.slice(at + 1);
    // Deeper than this report's own line, it is text quoted inside a report, or another nesting.
    const end = rest.findIndex(
      (each) => depth(each) <= depth(line) && any.some((report) => report.test(each.trim())),
    );
    const report = end < 0 ? rest : rest.slice(0, end);
    // A thrown message can print the asserted line too, but only deeper than the report's fields.
    const field = depth(report[0] ?? '');
    return !report.some((each) => depth(each) === field && each.trim() === repo.assertedLine);
  });
}
