/** File tools for the reading agent: list, read, and search, all confined to one folder. */
import { open, readdir, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

const MAX_FILE = 100 * 1024;
const MAX_SEARCH = 200;

export class OutsideFolder extends Error {
  name = 'OutsideFolder';
  constructor(name: string) {
    super(`outside the folder: ${name}`);
  }
}

async function check(root: string, name: string): Promise<string> {
  const full = path.resolve(root, name);
  const real = await realpath(full);
  const base = await realpath(root);
  if (real !== base && !real.startsWith(base + path.sep)) throw new OutsideFolder(name);
  return real;
}

export async function listFiles(root: string, folder: string): Promise<string[]> {
  const dir = await check(root, folder);
  const names = await readdir(dir, { withFileTypes: true });
  return names
    .filter((entry) => entry.name !== 'node_modules')
    .map((entry) => (entry.isDirectory() ? `${entry.name}/` : entry.name))
    .sort();
}

export async function readText(root: string, file: string): Promise<string> {
  const real = await check(root, file);
  const handle = await open(real, 'r');
  try {
    const buffer = Buffer.alloc(MAX_FILE);
    const { bytesRead } = await handle.read(buffer, 0, MAX_FILE, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function searchText(root: string, term: string, folder: string): Promise<string[]> {
  const dir = await check(root, folder);
  const base = await realpath(root);
  const matches: string[] = [];
  await scan(base, dir, term, matches);
  return matches;
}

async function scan(base: string, dir: string, term: string, out: string[]): Promise<void> {
  if (out.length >= MAX_SEARCH) return;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (out.length >= MAX_SEARCH) return;
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') await scan(base, path.join(dir, entry.name), term, out);
    } else if (entry.isFile()) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full);
      let num = 0;
      for (const line of (await readFile(full, 'utf8')).split('\n')) {
        num++;
        if (out.length >= MAX_SEARCH) return;
        if (line.includes(term)) out.push(`${rel}:${num}: ${line}`);
      }
    }
  }
}
