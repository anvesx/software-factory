/** Tells whether an earlier run already left the build room as this step would, so a repeat changes nothing. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { BASE_REF } from '#packages/run-rooms/run-rooms.ts';

export async function isReady(room: GitRoom, base: string, tests: TestFile[]): Promise<boolean> {
  // A missing ref or file only means the room still has to be built.
  const read = (...args: string[]) => room.git(...args).catch(() => null);
  if ((await read('rev-parse', '--verify', BASE_REF))?.trim() !== base) return false;
  if ((await read('merge-base', base, 'HEAD'))?.trim() !== base) return false;
  const held = await Promise.all(tests.map((file) => read('show', `HEAD:${file.path}`)));
  return tests.every((file, i) => held[i] === file.content);
}
