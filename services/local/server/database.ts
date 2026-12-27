/** Opens the database, and makes it first if Postgres does not have it yet. */
import pg from 'pg';
import { openPool } from '#packages/database/open.ts';

const ALREADY_THERE = ['42P04', '23505'];

export async function openDatabase(name: string): Promise<pg.Pool> {
  const admin = new pg.Client({ connectionString: address('postgres') });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(name)}`);
  } catch (error) {
    if (!ALREADY_THERE.includes(String((error as { code?: string }).code))) throw error;
  } finally {
    await admin.end();
  }
  return openPool(address(name));
}

function address(name: string): string {
  return `postgres://localhost:5432/${encodeURIComponent(name)}`;
}
