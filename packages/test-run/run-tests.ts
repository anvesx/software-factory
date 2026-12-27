/** Runs a set of tests in a locked room and reports each one by name, from the runner's own output. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox, SandboxResult } from '#contracts/ports/work/sandbox.ts';
import { crashed, resultOf } from './reports.ts';

export type Outcome = { name: string; result: 'passed' | 'failed' | 'not-run' };

const TEN_MINUTES = 600_000;

/** `not-run` covers a file that would not load: that proves nothing about the behaviour. */
export async function runTests(
  sandbox: Sandbox,
  repo: RepoProfile,
  room: string,
  tests: TestSet,
): Promise<Outcome[]> {
  return (await runTestsWithOutput(sandbox, repo, room, tests)).outcomes;
}

/** Also returns the failed tests that crashed instead of failing an assertion, and what the runner
 * printed, which says why. */
export async function runTestsWithOutput(
  sandbox: Sandbox,
  repo: RepoProfile,
  room: string,
  tests: TestSet,
): Promise<{ outcomes: Outcome[]; output: string; crashed: string[] }> {
  const files = tests.files.map((file) => file.path);
  const { output } = await runInRoom(sandbox, room, [...repo.testFiles, ...files]);
  const outcomes = tests.names.map((name) => ({ name, result: resultOf(name, output, repo) }));
  const failed = outcomes.filter((each) => each.result === 'failed').map((each) => each.name);
  return { outcomes, output, crashed: failed.filter((name) => crashed(name, output, repo)) };
}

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
