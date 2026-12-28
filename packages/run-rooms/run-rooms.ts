/** Where one run keeps its rooms on disk, and how the build room starts. `docs/step-guide.md` lists who uses which. */
import { rm } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import { GitRoom } from '#packages/git-room/room.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';

export type RoomName = 'read' | 'build' | 'verify' | 'push' | 'watch' | 'talk';

/** In the build room: the parent commit that the change is built on. */
export const BASE_REF = 'refs/factory/base';

type Place = { workDir: string; runId: string; name: RoomName; remoteUrl: string };

/** Deletes what an earlier try left in this room first. */
export async function freshRunRoom(place: Place): Promise<GitRoom> {
  await rm(path.join(place.workDir, place.runId, place.name), { recursive: true, force: true });
  return openRunRoom(place);
}

export function openRunRoom({ workDir, runId, name, remoteUrl }: Place): Promise<GitRoom> {
  return GitRoom.open(path.join(workDir, runId, name), remoteUrl);
}

/** Installs what the repo needs. A room that is not set up would make every test look broken. */
export async function setUpRoom(sandbox: Sandbox, repo: RepoProfile, room: GitRoom): Promise<void> {
  const { exitCode, output } = await runInRoom(sandbox, room.files, repo.setup);
  if (exitCode !== 0) throw new Error(`Setup of ${repo.name} failed: ${output.slice(-500)}`);
}

/** Puts the approved tests on top of `base`. The builder's work starts from the commit this returns. */
export async function startBuild(room: GitRoom, base: string, tests: TestFile[]): Promise<string> {
  await room.checkout(base);
  await room.git('update-ref', BASE_REF, base);
  await room.write(tests);
  return room.commit('Add the approved tests');
}
