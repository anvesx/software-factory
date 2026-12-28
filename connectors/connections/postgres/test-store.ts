/** A real test database and a stand-in vault for the connection store tests. */
import type { PulseLink } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { testDatabase } from '#packages/database/test-database.ts';
import { postgresConnections } from './postgres-connections.ts';

export const NOW = new Date('2026-01-15T10:00:00Z');
export const PULSE: PulseLink = {
  url: 'https://pulse.example.com',
  projectId: 'proj-1',
  projectName: 'Demo Project',
  personId: 'person-1',
  personName: 'Alice',
};
export const GITHUB: GitHubLink = {
  installationId: 12345,
  repositoryId: 9_876_543_210,
  owner: 'devx',
  repo: 'demo-repo',
  parentBranch: 'main',
};

/** Hides the text as the real vault does, and opens it only for the same purpose. */
const vault: Vault = {
  seal: async (secret, purpose) =>
    Buffer.from(JSON.stringify({ secret, purpose })).toString('base64'),
  open: async (sealed, purpose) => {
    const box = JSON.parse(Buffer.from(sealed, 'base64').toString('utf8'));
    if (box.purpose !== purpose) throw new VaultFailed();
    return box.secret;
  },
};

export async function testStore() {
  const database = await testDatabase();
  const pool = await database.open();
  const store = postgresConnections({ pool, vault, now: () => NOW });
  const addUser = async (id: string, role: string | null = 'requester', active = true) => {
    await pool.query('insert into users (id, email, role, active) values ($1, $2, $3, $4)', [
      id,
      `${id}@example.com`,
      role,
      active,
    ]);
    return id;
  };
  const close = async () => {
    await pool.end();
    await database.drop();
  };
  return { pool, store, addUser, close };
}
