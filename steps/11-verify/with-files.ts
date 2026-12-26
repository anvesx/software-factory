/** Puts test files or broken copies in the room for one run, then puts back what was there. */
import { lstat, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';
import type { GitRoom } from '#packages/git-room/room.ts';

export async function withFiles<T>(
  room: GitRoom,
  files: TestFile[],
  action: () => Promise<T>,
): Promise<T> {
  const before = await Promise.all(
    files.map((file) => contentOf(path.join(room.files, file.path))),
  );
  await room.write(files);
  try {
    return await action();
  } finally {
    for (const [i, file] of files.entries()) {
      const target = path.join(room.files, file.path);
      const old = before[i];
      await (old ? writeFile(target, old) : rm(target, { force: true }));
    }
  }
}

/** Null when there is no file. A link is refused: writing through it could leave the room. */
async function contentOf(target: string): Promise<Buffer | null> {
  const found = await lstat(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (found?.isSymbolicLink()) throw new Error(`${target} is a link`);
  return found ? readFile(target) : null;
}
