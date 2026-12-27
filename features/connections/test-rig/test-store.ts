/** An in-memory connection store and vault. `data` is open, so a test sees what was saved. */

import type {
  ConnectionStore,
  GitHubApp,
  GitHubGrant,
  GitHubLink,
  GitHubPerson,
  PulseLink,
} from '#contracts/ports/accounts/connections.ts';
import { GitHubAccountTaken, NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import type { Assignment } from '#contracts/ports/work/assignments.ts';

/** Not a real lock: it only shows that a changed text or another purpose does not open. */
export const testVault: Vault = {
  seal: async (secret, purpose) => {
    const body = Buffer.from(JSON.stringify([purpose, secret])).toString('base64url');
    return `${body}.${body.length}`;
  },
  open: async (sealed, purpose) => {
    try {
      const [body = '', length] = sealed.split('.');
      const [madeFor, secret] = JSON.parse(Buffer.from(body, 'base64url').toString());
      if (madeFor === purpose && Number(length) === body.length) return secret;
    } catch {
      // Falls through to the same refusal.
    }
    throw new VaultFailed();
  },
};

export function testStore() {
  const data = {
    pulse: new Map<string, { link: PulseLink; token: string }>(),
    github: new Map<string, GitHubLink>(),
    grants: new Map<string, GitHubGrant>(),
    accounts: new Map<string, GitHubPerson>(),
    app: null as GitHubApp | null,
    assignments: [] as Assignment[],
  };
  const store: ConnectionStore = {
    of: async (userId) => ({
      userId,
      pulse: data.pulse.get(userId)?.link ?? null,
      github: data.github.get(userId) ?? null,
    }),
    complete: async () => [],
    savePulse: async (userId, link, token) => void data.pulse.set(userId, { link, token }),
    pulseToken: async (userId) => {
      const saved = data.pulse.get(userId);
      if (!saved) throw new NotConnected('Pulse');
      return saved.token;
    },
    dropPulse: async (userId) => void data.pulse.delete(userId),
    saveGitHub: async (userId, link) => void data.github.set(userId, link),
    dropGitHub: async (userId) => {
      data.github.delete(userId);
      data.accounts.delete(userId);
    },
    userOfGitHub: async (id) => {
      const found = [...data.accounts].find(([, person]) => person.id === id);
      return found?.[0] ?? null;
    },
    saveGitHubAccount: async (userId, person) => {
      const owner = [...data.accounts].find(([, each]) => each.id === person.id)?.[0];
      if (owner && owner !== userId) throw new GitHubAccountTaken(person.login);
      data.accounts.set(userId, person);
    },
    saveGrant: async (userId, grant) => void data.grants.set(userId, grant),
    grant: async (userId) => data.grants.get(userId) ?? null,
    dropGrant: async (userId) => void data.grants.delete(userId),
    gitHubApp: async () => data.app,
    saveGitHubApp: async (app) => {
      data.app = app;
    },
  };
  return { store, data };
}
