/** Runs main's full check and every visible test, returning the first health failure. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { runInRoom, runTests } from '#packages/test-run/run-tests.ts';

export async function lookAt(sandbox: Sandbox, repo: RepoProfile, room: string, visible: TestSet) {
  const command = repo.fullCheck;
  let check = await runInRoom(sandbox, room, command);
  for (let tries = 1; check.exitCode !== 0 && tries < 3; tries += 1) {
    check = await runInRoom(sandbox, room, command);
  }
  if (check.exitCode !== 0) return { reason: 'Main check failed', command, output: check.output };
  const outcomes = await runTests(sandbox, repo, room, visible);
  const failed = outcomes.filter(({ result }) => result !== 'passed').map(({ name }) => name);
  if (failed.length === 0) return null;
  return visibleTestFailure({ sandbox, repo, room, visible, failed });
}

async function visibleTestFailure(subject: {
  sandbox: Sandbox;
  repo: RepoProfile;
  room: string;
  visible: TestSet;
  failed: string[];
}) {
  const { sandbox, repo, room, visible, failed } = subject;
  // `runTests` keeps only the results, so run the tests again to have output for the comments.
  const tests = [...repo.testFiles, ...visible.files.map(({ path }) => path)];
  const { output } = await runInRoom(sandbox, room, tests);
  const reason = `Visible tests did not pass: ${failed.join(', ')}`;
  return { reason, command: repo.testFiles, output };
}

export type Failure = NonNullable<Awaited<ReturnType<typeof lookAt>>>;
