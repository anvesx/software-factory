/** Opens the build room at its current clean commit with the approved plan and visible tests. */
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import type { StepContext } from '#contracts/handoff/step.ts';
import { openRunRoom } from '#packages/run-rooms/run-rooms.ts';

export type BuildRoom = {
  room: Awaited<ReturnType<typeof openRunRoom>>;
  before: string;
  plan: EvidenceMap['plan'];
  visible: EvidenceMap['visible-tests'];
};

export async function readyBuild(
  workDir: string,
  { run, repo, evidence }: StepContext,
): Promise<BuildRoom> {
  const plan = await evidence.latest('plan');
  const visible = await evidence.latest('visible-tests');
  if (!plan || !visible) throw new Error('Build needs the plan and visible-tests evidence');
  const place = { workDir, runId: run.id, remoteUrl: repo.remoteUrl, name: 'build' as const };
  const room = await openRunRoom(place);
  const before = await room.commitOf('HEAD');
  // A crashed earlier try may have left edits behind.
  await room.checkout(before);
  return { room, before, plan, visible };
}
