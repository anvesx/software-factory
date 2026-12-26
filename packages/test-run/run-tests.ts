/** Runs a set of tests in a locked room and reports each one by name, from the runner's own output. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox, SandboxResult } from '#contracts/ports/sandbox.ts';

export type Outcome = { name: string; result: 'passed' | 'failed' | 'not-run' };

const TEN_MINUTES = 600_000;

/** One command with no network. It may write only inside the room. */
export function runInRoom(
  sandbox: Sandbox,
  room: string,
  command: string[],
): Promise<SandboxResult> {
  const [program = '', ...args] = command;
  return sandbox.run({
    command: program,
    args,
    cwd: room,
    writable: [room],
    network: 'none',
    timeoutMs: TEN_MINUTES,
  });
}

/** `not-run` covers a file that would not load: that proves nothing about the behaviour. */
export async function runTests(
  sandbox: Sandbox,
  repo: RepoProfile,
  room: string,
  tests: TestSet,
): Promise<Outcome[]> {
  return (await runTestsWithOutput(sandbox, repo, room, tests)).outcomes;
}

/** Also returns what the runner printed, which says why a file would not load. */
export async function runTestsWithOutput(
  sandbox: Sandbox,
  repo: RepoProfile,
  room: string,
  tests: TestSet,
): Promise<{ outcomes: Outcome[]; output: string }> {
  const files = tests.files.map((file) => file.path);
  const { output } = await runInRoom(sandbox, room, [...repo.testFiles, ...files]);
  const lines = output.split('\n').map((line) => line.trim());
  const outcomes = tests.names.map((name) => ({ name, result: resultOf(name, lines, repo) }));
  return { outcomes, output };
}

function resultOf(name: string, lines: string[], repo: RepoProfile): Outcome['result'] {
  const reported = (pattern: string) => {
    const line = new RegExp(`^${pattern.replace('{name}', () => RegExp.escape(name))}$`);
    return lines.some((each) => line.test(each));
  };
  if (reported(repo.failedLine)) return 'failed';
  return reported(repo.passedLine) ? 'passed' : 'not-run';
}
