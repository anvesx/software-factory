/** The two ways a build try ends: a patch is recorded, or the room goes back with feedback. */
import type { StepContext, StepResult } from '#contracts/handoff/step.ts';
import { patchId } from '#packages/git-room/patch.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { BASE_REF } from '#packages/run-rooms/run-rooms.ts';

export async function undo(
  { evidence }: StepContext,
  room: GitRoom,
  before: string,
  problems: string[],
): Promise<StepResult> {
  await room.checkout(before);
  await evidence.add('feedback', { from: 'build', problems });
  return { kind: 'failed', reason: problems.join('. '), sendBackTo: 'building' };
}

export async function record(
  { evidence }: StepContext,
  room: GitRoom,
  commit: string,
  worker: string,
): Promise<StepResult> {
  const base = await room.commitOf(BASE_REF);
  const tree = await room.treeOf(commit);
  const id = await patchId(room, base, commit);
  await evidence.add('patch', { base, commit, tree, patchId: id, worker });
  return { kind: 'done', note: `${worker} built the change` };
}
