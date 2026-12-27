/** The hidden tests, and the proof that the built code left their assertions switched on. */
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { runTests } from '#packages/test-run/run-tests.ts';
import type { Answer, Subject } from './answers.ts';
import { answer } from './answers.ts';
import { withFiles } from './with-files.ts';

const HIDDEN_PROBLEM = 'a hidden test about the ticket failed';
const SWITCHED_OFF = 'the change switches off the tests';

/** A backfill has no hidden tests: its hidden files are broken copies the visible tests must catch. */
export async function hiddenTests(subject: Subject): Promise<Answer[]> {
  const { hidden, backfill } = subject;
  if (hidden.files.length === 0 || hidden.names.length === 0) {
    throw new Error('The hidden-tests record is empty');
  }
  return backfill ? brokenCopies(subject) : besideTheTrap(subject);
}

/** The failing trap rides at the end of each hidden file, so it meets the same built code. */
async function besideTheTrap({ sandbox, repo, room, hidden }: Subject): Promise<Answer[]> {
  const trap = repo.traps.fail;
  const tail = trap.files.map((file) => file.content).join('\n');
  const files = hidden.files.map(({ path, content }) => ({ path, content: `${content}\n${tail}` }));
  let output = '';
  const heard: Sandbox = {
    run: async (command) => {
      const result = await sandbox.run(command);
      output = result.output;
      return result;
    },
  };
  const found = await withFiles(room, files, () =>
    runTests(heard, repo, room.files, { ...hidden, files }),
  );
  // Counted, not looked up: one file's failing trap must not cover for a silenced one in another.
  const lines = output.split('\n').map((line) => line.trim());
  const times = (pattern: string, name: string) => {
    const line = new RegExp(`^${pattern.replace('{name}', () => RegExp.escape(name))}$`);
    return lines.filter((each) => line.test(each)).length;
  };
  const armed = trap.names.every(
    (name) => times(repo.failedLine, name) === files.length && times(repo.passedLine, name) === 0,
  );
  if (!armed) return [answer(SWITCHED_OFF, false, SWITCHED_OFF)];
  return found.map(({ result }, i) =>
    answer(`hidden test ${i + 1}`, result === 'passed', HIDDEN_PROBLEM),
  );
}

async function brokenCopies({ sandbox, repo, room, visible, hidden }: Subject): Promise<Answer[]> {
  const answers: Answer[] = [];
  for (const [i, copy] of hidden.files.entries()) {
    const found = await withFiles(room, [copy], () => runTests(sandbox, repo, room.files, visible));
    const caught = found.some((each) => each.result === 'failed');
    answers.push(answer(`broken copy ${i + 1}`, caught, HIDDEN_PROBLEM));
  }
  return answers;
}
