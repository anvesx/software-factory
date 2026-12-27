/** Gives each test file its own schema in `factory_test`, so files never see each other's rows. */
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { openPool } from './open.ts';

const SERVER = 'postgres://localhost:5432';
// Two test files may create the database at once; the loser gets one of these.
const ALREADY_THERE = new Set(['42P04', '23505']);

export async function testDatabase() {
  await query('postgres', 'create database factory_test').catch((error) => {
    if (!ALREADY_THERE.has(error.code)) throw error;
  });
  const schema = `test_${randomUUID().replaceAll('-', '')}`;
  await query('factory_test', `create schema ${schema}`);
  const connectionString = `${SERVER}/factory_test?options=-csearch_path%3D${schema}`;
  let tick = 0;
  const now = () => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++));
  const open = () => openPool(connectionString);
  return {
    connectionString,
    /** The caller ends the pool. */
    open,
    /** One second later on each call. */
    now,
    drop: () => query('factory_test', `drop schema ${schema} cascade`),
  };
}

async function query(database: string, sql: string): Promise<void> {
  const client = new pg.Client({ connectionString: `${SERVER}/${database}` });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}
