/** Puts files into a clean copy of `base`, tidies them, and always cleans up again. */
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Sandbox } from '#contracts/ports/work/sandbox.ts';
import type { GitRoom } from '#packages/git-room/room.ts';
import { runInRoom } from '#packages/test-run/run-tests.ts';

export type CleanRoom = <T>(
  files: TestFile[],
  use: (tidied: TestFile[]) => Promise<T>,
) => Promise<T>;

type Place = { room: GitRoom; sandbox: Sandbox; repo: RepoProfile; base: string };

export function cleanRoom({ room, sandbox, repo, base }: Place): CleanRoom {
  const at = (file: TestFile) => path.join(room.files, file.path);
  return async (files, use) => {
    await room.checkout(base);
    try {
      await room.write(files);
      const { exitCode, output } = await runInRoom(sandbox, room.files, repo.tidy);
      if (exitCode !== 0) throw new Error(`Tidy failed: ${output.slice(-500)}`);
      const read = async (file: TestFile) => ({
        path: file.path,
        content: await readFile(at(file), 'utf8'),
      });
      return await use(await Promise.all(files.map(read)));
    } finally {
      // Checkout keeps ignored files, so remove what was written first.
      await Promise.all(files.map((file) => rm(at(file), { force: true })));
      await room.checkout(base);
    }
  };
}
