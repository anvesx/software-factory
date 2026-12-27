/** Opens the factory's database and brings its tables up to date. Every Postgres connector shares this pool. */
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { transaction } from './transaction.ts';

const MIGRATIONS = new URL('./migrations/', import.meta.url);

/** The caller ends the pool. */
export async function openPool(connectionString: string): Promise<pg.Pool> {
  const pool = new pg.Pool({ connectionString });
  // Without a listener, one dropped idle connection would stop the whole program.
  pool.on('error', (error) => console.error('The database lost an idle connection', error));
  try {
    await migrate(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }
  return pool;
}

/** Applies each file once, in the order of its number. All of them are kept, or none. */
async function migrate(pool: pg.Pool): Promise<void> {
  const files = await migrationFiles();
  await transaction(pool, async (client) => {
    await waitForOtherPrograms(client);
    await limitWaiting(client);
    const applied = await appliedMigrations(client);
    for (const file of files.filter((name) => !applied.has(name))) await apply(client, file);
  });
}

async function migrationFiles(): Promise<string[]> {
  return (await readdir(MIGRATIONS)).filter((file) => file.endsWith('.sql')).sort();
}

/** Two programs that start at once would otherwise collide. */
async function waitForOtherPrograms(client: pg.PoolClient): Promise<void> {
  await client.query(`select pg_advisory_xact_lock(hashtext('run-store migrations'))`);
}

/** A change stuck behind a busy table blocks everyone who queues after it, so it gives up instead. */
async function limitWaiting(client: pg.PoolClient): Promise<void> {
  await client.query(`set local lock_timeout = '5s'`);
  await client.query(`set local statement_timeout = '60s'`);
}

async function appliedMigrations(client: pg.PoolClient): Promise<Set<string>> {
  await client.query(
    'create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())',
  );
  const { rows } = await client.query<{ name: string }>('select name from migrations');
  return new Set(rows.map((row) => row.name));
}

async function apply(client: pg.PoolClient, file: string): Promise<void> {
  await client.query(await readFile(new URL(file, MIGRATIONS), 'utf8'));
  await client.query('insert into migrations (name) values ($1)', [file]);
}
