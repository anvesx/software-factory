/** Makes a database look the way an older factory left it, for tests of a migration. */
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const MIGRATIONS = new URL('./migrations/', import.meta.url);

/** Applies every migration before `next`, such as `007`, and then adds the old rows. */
export async function upgradedUntil(
  next: string,
  connectionString: string,
  oldRows: string[],
): Promise<void> {
  const old = new pg.Client({ connectionString });
  await old.connect();
  await old.query('create table migrations (name text primary key, applied_at timestamptz)');
  for (const file of (await readdir(MIGRATIONS)).sort().filter((name) => name < next)) {
    await old.query(await readFile(new URL(file, MIGRATIONS), 'utf8'));
    await old.query('insert into migrations values ($1, now())', [file]);
  }
  for (const row of oldRows) await old.query(row);
  await old.end();
}
