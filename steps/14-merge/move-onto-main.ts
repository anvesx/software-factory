/** Main moved after the checks. The change moves onto it and is checked again, never merged here. */
import type { Patch } from '#contracts/handoff/evidence.ts';
import type { StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { replay } from '#packages/git-room/patch.ts';
import { BASE_REF, openRunRoom, startBuild } from '#packages/run-rooms/run-rooms.ts';

export async function moveOntoMain(
  { codeHost, workDir }: { codeHost: CodeHost; workDir: string },
  { run, repo, evidence }: StepContext,
  patch: Patch,
): Promise<StepResult> {
  // Read main before the room is opened, so the fetch is sure to hold it.
  const base = await codeHost.mainCommit();
  const room = await openRunRoom({
    workDir,
    runId: run.id,
    name: 'build',
    remoteUrl: repo.remoteUrl,
  });
  const commit = await replay(room, patch, base);
  if (commit === null) {
    const tests = await evidence.latest('visible-tests');
    if (!tests) throw new Error('Merge needs visible-tests');
    await startBuild(room, base, tests.files);
    const problems = ['The change clashes with newer commits on main'];
    await evidence.add('feedback', { from: 'merge', problems });
    return { kind: 'failed', reason: 'The change clashes with main', sendBackTo: 'building' };
  }
  await room.git('update-ref', BASE_REF, base);
  await room.checkout(commit);
  // The patchId is carried over, not recomputed: the person approved this change, not its context.
  await evidence.add('patch', { ...patch, base, commit, tree: await room.treeOf(commit) });
  return { kind: 'failed', reason: 'Main moved; every check runs again', sendBackTo: 'verifying' };
}
