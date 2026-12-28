/** An in-memory connection store and vault. `saved` is open, so a test sees what was saved. */

import type {
  ConnectionStore,
  GitHubApp,
  GitHubGrant,
  GitHubPerson,
  PulseLink,
} from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import type { Assignment } from '#contracts/ports/work/assignments.ts';
import { gitHubChoices } from './test-github-choices.ts';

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
  const saved = {
    pulse: new Map<string, { link: PulseLink; token: string }>(),
    repos: new Map<string, GitHubLink[]>(),
    grants: new Map<string, GitHubGrant>(),
    accounts: new Map<string, GitHubPerson>(),
    app: null as GitHubApp | null,
    assignments: [] as Assignment[],
  };
  const store: ConnectionStore = {
    ...gitHubChoices(saved),
    of: async (userId) => ({
      userId,
      pulse: saved.pulse.get(userId)?.link ?? null,
      repos: saved.repos.get(userId) ?? [],
    }),
    complete: async () => [],
    savePulse: async (userId, link, token) => void saved.pulse.set(userId, { link, token }),
    pulseToken: async (userId) => {
      const found = saved.pulse.get(userId);
      if (!found) throw new NotConnected('Pulse');
      return found.token;
    },
    dropPulse: async (userId) => void saved.pulse.delete(userId),
    gitHubApp: async () => saved.app,
    saveGitHubApp: async (app) => {
      saved.app = app;
    },
  };
  return { store, saved };
}
