/** Makes a database look the way an older factory left it, for tests of a migration. */
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { migrationFiles } from './migration-files.ts';

/** Applies every migration before `next`, such as `007`, and then adds the old rows. */
export async function upgradedUntil(
  next: string,
  connectionString: string,
  oldRows: string[],
): Promise<void> {
  const old = new pg.Client({ connectionString });
  await old.connect();
  await old.query('create table migrations (name text primary key, applied_at timestamptz)');
  for (const { name, url } of (await migrationFiles()).filter((file) => file.name < next)) {
    await old.query(await readFile(url, 'utf8'));
    await old.query('insert into migrations values ($1, now())', [name]);
  }
  for (const row of oldRows) await old.query(row);
  await old.end();
}
