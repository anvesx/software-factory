/** Opens the run store, and makes its database first if Postgres does not have it yet. */
import pg from 'pg';
import { postgresRunStore } from '#connectors/run-store/postgres/postgres-run-store.ts';

const ALREADY_THERE = ['42P04', '23505'];
const address = (name: string) => `postgres://localhost:5432/${encodeURIComponent(name)}`;

export async function openDatabase(name: string, now: () => Date) {
  const admin = new pg.Client({ connectionString: address('postgres') });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`);
  } catch (error) {
    if (!ALREADY_THERE.includes(String((error as { code?: string }).code))) throw error;
  } finally {
    await admin.end();
  }
  return postgresRunStore({ connectionString: address(name), now });
}
