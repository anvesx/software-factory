/** Helpers for the real-install.machine.test.ts file. */

import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';

export async function tempFolder(t: TestContext): Promise<string> {
  const folder = await realpath(await mkdtemp(path.join(tmpdir(), 'real-install-')));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

/** A small repo with one package and its lockfile. */
export async function shop(folder: string, lock: string[]): Promise<string> {
  const repo = path.join(folder, 'repo');
  await mkdir(repo);
  const card = { name: 'shop', version: '1.0.0', dependencies: { zod: '4.6.7' } };
  await writeFile(path.join(repo, 'package.json'), JSON.stringify(card));
  run(lock, repo);
  return repo;
}

export async function filesOf(repo: string): Promise<Record<string, string>> {
  const entries = await readdir(repo, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  const texts = names.map(async (name) => [name, await readFile(path.join(repo, name), 'utf8')]);
  return Object.fromEntries(await Promise.all(texts));
}

export function run([program = '', ...args]: string[], cwd: string): string {
  return execFileSync(program, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
}
