/** Reads the runner's output: how each test ended, and whether a failed one crashed. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Outcome } from './run-tests.ts';

export function resultOf(name: string, output: string, repo: RepoProfile): Outcome['result'] {
  const lines = output.split('\n').map((line) => line.trim());
  const reported = (pattern: string) => {
    const line = reportOf(pattern, RegExp.escape(name));
    return lines.some((each) => line.test(each));
  };
  if (reported(repo.failedLine)) return 'failed';
  return reported(repo.passedLine) ? 'passed' : 'not-run';
}

/** `name` is part of the pattern, not plain text: the caller escapes a real test name. */
function reportOf(pattern: string, name: string): RegExp {
  return new RegExp(`^${pattern.replace('{name}', () => name)}$`);
}

/** A failed test crashed when any report of its failure lacks the asserted line. */
export function crashed(name: string, output: string, repo: RepoProfile): boolean {
  const lines = output.split('\n');
  const own = reportOf(repo.failedLine, RegExp.escape(name));
  const any = [repo.failedLine, repo.passedLine].map((pattern) => reportOf(pattern, '.*'));
  return lines.some((line, at) => {
    if (!own.test(line.trim())) return false;
    return !hasField(reportAfter(line, lines.slice(at + 1), any), repo.assertedLine);
  });
}

/** Deeper than the report's own line, a line is text quoted inside a report, or another nesting. */
function reportAfter(line: string, rest: string[], any: RegExp[]): string[] {
  const end = rest.findIndex(
    (each) => depth(each) <= depth(line) && any.some((report) => report.test(each.trim())),
  );
  return end < 0 ? rest : rest.slice(0, end);
}

function depth(line: string): number {
  return line.length - line.trimStart().length;
}

/** A thrown message can print the asserted line too, but only deeper than the report's fields. */
function hasField(report: string[], field: string): boolean {
  const fieldDepth = depth(report[0] ?? '');
  return report.some((each) => depth(each) === fieldDepth && each.trim() === field);
}
