/** Signs the short-lived login that proves a request comes from the GitHub App itself. */
import { createSign } from 'node:crypto';
import type { GitHubApp } from '#contracts/ports/accounts/connections.ts';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';

// GitHub allows ten minutes at most. Starting a minute early forgives a clock that runs fast.
const EARLY_SECONDS = 60;
const LASTS_SECONDS = 540;

export function appLogin(app: GitHubApp, now: Date): string {
  const seconds = Math.floor(now.getTime() / 1000);
  const claims = { iat: seconds - EARLY_SECONDS, exp: seconds + LASTS_SECONDS, iss: app.clientId };
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(claims)}`;
  try {
    const signature = createSign('RSA-SHA256').update(unsigned).sign(app.privateKey, 'base64url');
    return `${unsigned}.${signature}`;
  } catch {
    // The cause may quote the key, so it is left out.
    throw new GitHubRefused('The GitHub App key is not valid. Create the App again.');
  }
}

function encode(part: object): string {
  return Buffer.from(JSON.stringify(part)).toString('base64url');
}
