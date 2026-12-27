/** Asks the remote what files a commit holds, so only the verified ones can reach main. */
import type { StepContext } from '#contracts/handoff/step.ts';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';

export async function holdsTree(
  { codeHost, workDir }: { codeHost: CodeHost; workDir: string },
  { run }: StepContext,
  commit: string,
  tree: string,
): Promise<boolean> {
  const { remoteUrl } = codeHost;
  const room = await openRunRoom({ workDir, runId: run.id, name: 'build', remoteUrl });
  // By commit, not by branch: a merged pull request's branch may already be deleted.
  await room.git('fetch', '-q', remoteUrl, commit);
  return (await room.treeOf(commit)) === tree;
}
