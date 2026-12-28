/** Plain text search for the reading agent, confined to one folder. */
import type { Dirent } from 'node:fs';
import { readdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { check, readStart } from './tools.ts';

const MAX_SEARCH = 200;

export async function searchText(root: string, term: string, folder: string): Promise<string[]> {
  const dir = await check(root, folder);
  const base = await realpath(root);
  const matches: string[] = [];
  await scan({ base, dir, term, out: matches });
  return matches;
}

type ScanCtx = { base: string; dir: string; term: string; out: string[] };

async function scan(ctx: ScanCtx): Promise<void> {
  if (ctx.out.length >= MAX_SEARCH) return;
  const entries = await readdir(ctx.dir, { withFileTypes: true });
  for (const entry of entries) {
    if (ctx.out.length >= MAX_SEARCH) return;
    await scanEntry(ctx, entry);
  }
}

async function scanEntry(ctx: ScanCtx, entry: Dirent): Promise<void> {
  if (entry.isDirectory() && entry.name !== 'node_modules') {
    await scan({ ...ctx, dir: path.join(ctx.dir, entry.name) });
  } else if (entry.isFile()) {
    await scanFile(ctx, entry);
  }
}

async function scanFile(ctx: ScanCtx, entry: Dirent): Promise<void> {
  const full = path.join(ctx.dir, entry.name);
  const rel = path.relative(ctx.base, full);
  const lines = (await readStart(full)).split('\n');
  for (let num = 0; num < lines.length && ctx.out.length < MAX_SEARCH; num++) {
    if (lines[num]?.includes(ctx.term)) ctx.out.push(`${rel}:${num + 1}: ${lines[num]}`);
  }
}
