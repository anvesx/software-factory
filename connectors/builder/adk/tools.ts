/** File tools for the reading agent: list and read, both confined to one folder. */
import { open, readdir, realpath } from 'node:fs/promises';
import path from 'node:path';

const MAX_FILE = 100 * 1024;

class OutsideFolder extends Error {
  name = 'OutsideFolder';
  constructor(name: string) {
    super(`outside the folder: ${name}`);
  }
}

export async function listFiles(root: string, folder: string): Promise<string[]> {
  const dir = await check(root, folder);
  const names = await readdir(dir, { withFileTypes: true });
  return names
    .filter((entry) => entry.name !== 'node_modules')
    .map((entry) => (entry.isDirectory() ? `${entry.name}/` : entry.name))
    .sort();
}

/** The real path of a name in the folder. A link that leads out is refused too. */
export async function check(root: string, name: string): Promise<string> {
  const full = path.resolve(root, name);
  const real = await realpath(full);
  const base = await realpath(root);
  if (real !== base && !real.startsWith(base + path.sep)) throw new OutsideFolder(name);
  return real;
}

export async function readText(root: string, file: string): Promise<string> {
  return readStart(await check(root, file));
}

/** Nobody chose the files of a repository for their size, so no tool reads a whole one. */
export async function readStart(file: string): Promise<string> {
  const handle = await open(file, 'r');
  try {
    const buffer = Buffer.alloc(MAX_FILE);
    const { bytesRead } = await handle.read(buffer, 0, MAX_FILE, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await handle.close();
  }
}
