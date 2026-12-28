/** Lists the table changes. Each is recorded by its file name alone, so moving one between folders never runs it again. */
import { readdir } from 'node:fs/promises';
import path from 'node:path';

const MIGRATIONS = new URL('./migrations/', import.meta.url);

export type Migration = { name: string; url: URL };

/** In the order of their numbers, whichever folder holds them. */
export async function migrationFiles(): Promise<Migration[]> {
  const entries = await readdir(MIGRATIONS, { recursive: true });
  return entries
    .filter((entry) => entry.endsWith('.sql'))
    .map((entry) => ({ name: path.basename(entry), url: new URL(entry, MIGRATIONS) }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}
