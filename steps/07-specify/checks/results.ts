/** Decides whether the results on today's code are ones a set of tests may have. */
import type { Outcome } from '#packages/test-run/run-tests.ts';

const MOST_OUTPUT = 2_000;

/** Backfill tests must all pass. A new test may pass if it guards what must stay, but not all may. */
export function checkResults(outcomes: Outcome[], output: string, backfill: boolean): void {
  if (backfill) {
    const wrong = outcomes.filter((each) => each.result !== 'passed');
    if (wrong.length > 0) throw told('Every test must be reported as passed', wrong, output);
    return;
  }
  if (outcomes.some((each) => each.result === 'not-run')) {
    throw told('Every test must run', outcomes, output);
  }
  if (!outcomes.some((each) => each.result === 'failed')) {
    throw told('At least one test must fail on today’s code', outcomes, output);
  }
}

function told(rule: string, outcomes: Outcome[], output: string) {
  const found = outcomes.map((each) => `${each.name}: ${each.result}`).join(', ');
  const unrun = outcomes.some((each) => each.result === 'not-run');
  return new Error(`${rule}. Got ${found}${unrun ? `\n${tail(output)}` : ''}`);
}

export function tail(output: string) {
  return output.slice(-MOST_OUTPUT);
}
