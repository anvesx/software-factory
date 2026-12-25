/** Writes files under one folder and refuses any path that leaves it, even through a link. */
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { TestFile } from '#contracts/handoff/evidence.ts';

export async function writeFiles(root: string, files: TestFile[]): Promise<void> {
  const realRoot = await realpath(root);
  for (const file of files) {
    const target = path.resolve(realRoot, file.path);
    refuseOutside(realRoot, target, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    refuseOutside(realRoot, `${await realpath(path.dirname(target))}/file`, file.path);
    await writeFile(target, file.content);
  }
}

function refuseOutside(root: string, target: string, asked: string): void {
  if (!target.startsWith(`${root}/`)) throw new Error(`${asked} is outside the room`);
}
