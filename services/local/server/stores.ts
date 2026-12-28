/** Opens all the Postgres stores and the local vault. */
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import type { Pool } from 'pg';
import { postgresAgentCalls } from '#connectors/agent-calls/postgres/postgres-agent-calls.ts';
import { postgresAssignments } from '#connectors/assignments/postgres/postgres-assignments.ts';
import { postgresConnections } from '#connectors/connections/postgres/postgres-connections.ts';
import { postgresPeople } from '#connectors/people/postgres/postgres-people.ts';
import { postgresRunStore } from '#connectors/run-store/postgres/postgres-run-store.ts';
import { postgresSessions } from '#connectors/sessions/postgres/postgres-sessions.ts';
import { postgresUsage } from '#connectors/usage/postgres/postgres-usage.ts';
import { localVault } from '#connectors/vault/local/local-vault.ts';

export type Stores = Awaited<ReturnType<typeof openStores>>;

export async function openStores(pool: Pool, dataDir: string) {
  const now = () => new Date();
  const vault = await localVault({ keyFile: path.join(dataDir, 'secrets.key') });
  return {
    agentCalls: postgresAgentCalls({ pool, now }),
    usage: postgresUsage({ pool }),
    runs: postgresRunStore({ pool, now }),
    people: postgresPeople({ pool, now }),
    sessions: postgresSessions({ pool, now, newSecret }),
    connections: postgresConnections({ pool, vault, now }),
    assignments: postgresAssignments({ pool, now }),
    vault,
  };
}

export function newSecret(): string {
  return randomBytes(32).toString('base64url');
}
