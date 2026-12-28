/** Fills a test database with runs, questions and Gemini calls. */
import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

export const CUSTOMER = 'devx';
export const DAY = { from: new Date('2026-03-01T00:00:00Z'), to: new Date('2026-03-02T00:00:00Z') };
export const NOON = new Date('2026-03-01T12:00:00Z');

export async function addRun(
  pool: Pool,
  id: string,
  { customer = CUSTOMER, state = 'closed', at = NOON } = {},
) {
  await pool.query(
    `insert into runs (id, customer_id, ticket_id, repo, state, version, attempt,
       factory_version, updated_at, parent_branch)
     values ($1, $2, $3, 'acme/shop', $4, 2, 1, 'v1', $5, 'main')`,
    [id, customer, `T-${id}`, state, at],
  );
  const later = new Date(at.getTime() + 60_000);
  await pool.query(
    `insert into run_events (run_id, customer_id, version, at, to_state, actor, note)
     values ($1, $2, 1, $3, 'received', 'factory', ''), ($1, $2, 2, $4, $5, 'factory', '')`,
    [id, customer, at, later, state],
  );
}

export async function addRecord(pool: Pool, runId: string, kind: string, body: object) {
  await pool.query(
    'insert into evidence (run_id, customer_id, kind, body) values ($1, $2, $3, $4)',
    [runId, CUSTOMER, kind, body],
  );
}

export async function addQuestion(pool: Pool, runId: string, stage: string, at = NOON) {
  const id = randomUUID();
  await pool.query(
    `insert into agent_calls (id, run_id, stage, worker, prompt, at, took_ms)
     values ($1, $2, $3, 'gemini', $4, $5, 1500)`,
    [id, runId, stage, `Do the ${stage} step`, at],
  );
  return id;
}

type Call = { question?: string; model?: string; at?: Date; settled?: boolean; tokens?: number };

export async function addCall(pool: Pool, micros: number, call: Call = {}) {
  const { question, model = 'flash', at = NOON, settled = true, tokens } = call;
  await pool.query(
    `insert into gemini_calls (at, model, micros, settled, agent_call_id, input_tokens, output_tokens)
     values ($1, $2, $3, $4, $5, $6, $6)`,
    [at, model, micros, settled, question, tokens],
  );
}
