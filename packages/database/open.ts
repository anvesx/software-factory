/** Opens the factory's database and brings its tables up to date. Every Postgres connector shares this pool. */
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { transaction } from './transaction.ts';

const MIGRATIONS = new URL('./migrations/', import.meta.url);

/** Applies each file once, in the order of its number. All of them are kept, or none. */
async function migrate(pool: pg.Pool): Promise<void> {
  const files = (await readdir(MIGRATIONS)).filter((file) => file.endsWith('.sql')).sort();
  await transaction(pool, async (client) => {
    // Two programs that start at once would otherwise collide.
    await client.query(`select pg_advisory_xact_lock(hashtext('run-store migrations'))`);
    await client.query(
      'create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())',
    );
    const { rows } = await client.query<{ name: string }>('select name from migrations');
    const applied = new Set(rows.map((row) => row.name));
    for (const file of files.filter((name) => !applied.has(name))) {
      await client.query(await readFile(new URL(file, MIGRATIONS), 'utf8'));
      await client.query('insert into migrations (name) values ($1)', [file]);
    }
  });
}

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
