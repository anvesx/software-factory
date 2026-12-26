/** The questions only running code can answer. Test output is read by `runTests` and never kept. */
import { runInRoom, runTests } from '#packages/test-run/run-tests.ts';
import { type Answer, answer, type Subject } from './answers.ts';
import { withFiles } from './with-files.ts';

const HIDDEN_PROBLEM = 'a hidden test about the ticket failed';

export async function traps({ sandbox, repo, room }: Subject): Promise<Answer[]> {
  for (const [tests, expected] of [
    [repo.traps.pass, 'passed'],
    [repo.traps.fail, 'failed'],
  ] as const) {
    const found = await withFiles(room, tests.files, () =>
      runTests(sandbox, repo, room.files, tests),
    );
    if (found.length === 0 || found.some((each) => each.result !== expected)) {
      throw new Error(`The test runner of ${repo.name} did not report a trap test as ${expected}`);
    }
  }
  return [answer('the test runner tells the truth', true, '')];
}

export async function fullCheck({ sandbox, repo, room }: Subject): Promise<Answer[]> {
  const name = repo.fullCheck.join(' ');
  const problem = `the command "${name}" failed`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { exitCode } = await runInRoom(sandbox, room.files, repo.fullCheck);
    if (exitCode === 0) return [answer(name, true, problem, attempt > 1 ? 'flaky' : '')];
  }
  return [answer(name, false, problem, 'failed three times')];
}

export async function visibleTests({ sandbox, repo, room, visible }: Subject): Promise<Answer[]> {
  if (visible.names.length === 0) throw new Error('The visible-tests record names no test');
  const found = await runTests(sandbox, repo, room.files, visible);
  return found.map(({ name, result }) =>
    answer(name, result === 'passed', `the test "${name}" did not pass`, result),
  );
}

/** A backfill has no hidden tests: its hidden files are broken copies the visible tests must catch. */
export async function hiddenTests(subject: Subject): Promise<Answer[]> {
  const { sandbox, repo, room, visible, hidden, backfill } = subject;
  if (hidden.files.length === 0 || hidden.names.length === 0) {
    throw new Error('The hidden-tests record is empty');
  }
  if (!backfill) {
    const found = await withFiles(room, hidden.files, () =>
      runTests(sandbox, repo, room.files, hidden),
    );
    return found.map(({ result }, i) =>
      answer(`hidden test ${i + 1}`, result === 'passed', HIDDEN_PROBLEM),
    );
  }
  const answers: Answer[] = [];
  for (const [i, copy] of hidden.files.entries()) {
    const found = await withFiles(room, [copy], () => runTests(sandbox, repo, room.files, visible));
    const caught = found.some((each) => each.result === 'failed');
    answers.push(answer(`broken copy ${i + 1}`, caught, HIDDEN_PROBLEM));
  }
  return answers;
}
