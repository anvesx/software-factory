/** Finds the files that import a given file, by reading the code of one commit. */
import { posix } from 'node:path';
import type { GitRoom } from '#packages/git-room/room.ts';
import { filesHolding } from './grep.ts';
import { importsFile, moduleName } from './imports.ts';

const CODE = ['*.ts', '*.tsx', '*.mts', '*.cts', '*.js', '*.jsx', '*.mjs', '*.cjs', '*.py'];

/** A folder, or a file that is not there yet, has no users. */
export async function usersOf(room: GitRoom, base: string, path: string): Promise<string[]> {
  if (!(await isFile(room, base, path))) return [];
  const words = [posix.basename(path).replace(/\.\w+$/, ''), posix.basename(moduleName(path))];
  const users: string[] = [];
  for (const file of await filesHolding(room, base, [...new Set(words)], ...CODE)) {
    if (file === path) continue;
    const code = await room.git('show', `${base}:${file}`);
    if (importsFile(file, code, path)) users.push(file);
  }
  return users.sort();
}

async function isFile(room: GitRoom, base: string, path: string): Promise<boolean> {
  const line = await room.git('ls-tree', base, '--', path);
  return line.split(/\s/)[1] === 'blob';
}
