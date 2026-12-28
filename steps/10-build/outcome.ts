/** The ways a build try ends: the patch is recorded, reused, or sent back with feedback. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { StepContext, StepResult } from '#contracts/handoff/step.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { patchId } from '#packages/git-room/patch.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { BASE_REF } from '#packages/run-rooms/run-rooms.ts';
import { commitAside, problemsIn } from './commit.ts';

type Change = {
  room: GitRoom;
  before: string;
  worker: string;
  repo: RepoProfile;
  paths: string[];
  visible: { files: TestFile[] };
};

export async function finishBuild(
  { sandbox }: { sandbox: Sandbox },
  context: StepContext,
  change: Change,
): Promise<StepResult> {
  const { room, before, worker, repo, paths, visible } = change;
  if (!(await room.git('status', '--porcelain'))) return unchangedBuild(context, room, before);
  const commit = await commitAside(sandbox, repo, room, before);
  const rules = { paths, tests: visible.files, protectedPaths: repo.protectedPaths };
  const problems = await problemsIn(room, commit, rules);
  if (problems.length > 0) return undo(context, room, before, problems);
  await room.checkout(commit);
  return record(context, room, commit, worker);
}

async function unchangedBuild(
  context: StepContext,
  room: GitRoom,
  before: string,
): Promise<StepResult> {
  const earlier = await context.evidence.latest('patch');
  if (!earlier) return undo(context, room, before, ['The agent changed no file']);
  await context.evidence.add('patch', earlier);
  return { kind: 'done', note: 'No new edit: the earlier patch stands' };
}

async function undo(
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
  const filesChanged = await countFiles(room, base, commit);
  await evidence.add('patch', { base, commit, tree, patchId: id, worker, filesChanged });
  return { kind: 'done', note: `${worker} built the change` };
}

async function countFiles(room: GitRoom, base: string, commit: string): Promise<number> {
  const names = await room.git('diff', '--name-only', '--find-renames', '-z', base, commit);
  return names.split('\0').filter(Boolean).length;
}
