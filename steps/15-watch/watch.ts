/** Looks at main once, right after the merge: the full check, then every visible test by name. */
import type { TestSet } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Step } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { freshRunRoom, setUpRoom } from '#packages/run-rooms/run-rooms.ts';
import { runInRoom, runTests } from '#packages/test-run/run-tests.ts';

type Deps = { sandbox: Sandbox; codeHost: CodeHost; tickets: TicketSource; workDir: string };

export function watchStep(deps: Deps): Step {
  return async ({ run, repo, evidence }) => {
    const merge = await evidence.latest('merge');
    if (!merge) throw new Error('Missing merge evidence');
    const visible = await evidence.latest('visible-tests');
    if (!visible?.names.length) throw new Error('Missing visible-tests evidence');
    const pullRequest = await evidence.latest('pull-request');
    if (!pullRequest) throw new Error('Missing pull-request evidence');
    const room = await freshRunRoom({
      workDir: deps.workDir,
      runId: run.id,
      name: 'watch',
      remoteUrl: repo.remoteUrl,
    });
    await room.checkout(merge.commit);
    try {
      await setUpRoom(deps.sandbox, repo, room);
    } catch (error) {
      return { kind: 'needs-access', what: error instanceof Error ? error.message : String(error) };
    }
    const broken = await lookAt(deps.sandbox, repo, room.files, visible);
    if (!broken) return { kind: 'done', note: 'Main is healthy' };
    const { reason, command, output } = broken;
    const text = `${reason}\nCommand: \`${command.join(' ')}\`\nOutput:\n${output.slice(-2000)}`;
    await deps.tickets.comment(run.ticketId, 'factory', text);
    await deps.codeHost.comment(pullRequest.number, text);
    return { kind: 'failed', reason };
  };
}

/** Null when main is healthy. */
async function lookAt(sandbox: Sandbox, repo: RepoProfile, room: string, visible: TestSet) {
  const command = repo.fullCheck;
  let check = await runInRoom(sandbox, room, command);
  for (let tries = 1; check.exitCode !== 0 && tries < 3; tries += 1) {
    check = await runInRoom(sandbox, room, command);
  }
  if (check.exitCode !== 0) return { reason: 'Main check failed', command, output: check.output };
  const outcomes = await runTests(sandbox, repo, room, visible);
  const failed = outcomes.filter(({ result }) => result !== 'passed').map(({ name }) => name);
  if (!failed.length) return null;
  // `runTests` keeps only the results, so run the tests again to have output for the comments.
  const tests = [...repo.testFiles, ...visible.files.map(({ path }) => path)];
  const { output } = await runInRoom(sandbox, room, tests);
  const reason = `Visible tests did not pass: ${failed.join(', ')}`;
  return { reason, command: repo.testFiles, output };
}
