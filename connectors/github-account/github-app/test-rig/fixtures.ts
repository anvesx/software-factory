/** One GitHub App with a real key pair, and a clock the test can move. */
import { generateKeyPairSync } from 'node:crypto';
import type { TestContext } from 'node:test';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import type { GitHubLink } from '#contracts/ports/accounts/repos.ts';
import { gitHubAccount } from '../github-app.ts';
import type { Handler } from './fake-github.ts';
import { fakeGitHub } from './fake-github.ts';

// GitHub hands out keys in the older PKCS#1 form.
export const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
});

export const app: GitHubApp = {
  id: 4711,
  slug: 'our-factory',
  clientId: 'Iv23.client',
  clientSecret: 'CLIENT-SECRET',
  privateKey: keys.privateKey,
};

export const link = (repo: string, repositoryId: number): GitHubLink => ({
  installationId: 77,
  repositoryId,
  owner: 'ana',
  repo,
  parentBranch: 'main',
});

export async function connected(t: TestContext, handler: (base: string) => Handler) {
  const { now, pass } = makeClock();
  const { asked, url } = await fakeGitHub(t, handler);
  return { asked, now, pass, url, account: gitHubAccount({ now, apiUrl: url, webUrl: url }) };
}

export function makeClock(start = '2026-05-01T10:00:00Z') {
  let at = Date.parse(start);
  return {
    now: () => new Date(at),
    pass: (minutes: number) => {
      at += minutes * 60_000;
    },
  };
}
