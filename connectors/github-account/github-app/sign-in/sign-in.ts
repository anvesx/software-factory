/** Creates the GitHub App and signs a person in to it. */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { GitHubApp, GitHubGrant } from '#contracts/ports/accounts/connections.ts';
import type { GitHubAccount } from '#contracts/ports/accounts/github-account.ts';
import type { GitHubServer } from '../call.ts';
import { call } from '../call.ts';

const EIGHT_HOURS_IN_SECONDS = 8 * 60 * 60;
const text = z.string().min(1);
const CREATED_APP = z.object({
  id: z.number(),
  slug: text,
  client_id: text,
  client_secret: text,
  pem: text,
});
const SIGNED_IN = z.object({
  access_token: text,
  expires_in: z.number().default(EIGHT_HOURS_IN_SECONDS),
});

export async function createApp(api: GitHubServer, code: string): Promise<GitHubApp> {
  const created = await call(api, {
    method: 'POST',
    path: `/app-manifests/${encodeURIComponent(code)}/conversions`,
    shownPath: '/app-manifests/…/conversions',
    answer: CREATED_APP,
  });
  return {
    id: created.id,
    slug: created.slug,
    clientId: created.client_id,
    clientSecret: created.client_secret,
    privateKey: created.pem,
  };
}

export function signInUrl(
  webUrl: string,
  app: GitHubApp,
  attempt: Parameters<GitHubAccount['signInUrl']>[1],
): string {
  const question = new URLSearchParams({
    client_id: app.clientId,
    redirect_uri: attempt.callback,
    state: attempt.state,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  return `${webUrl}/login/oauth/authorize?${question}`;
}

export async function finishSignIn(
  web: GitHubServer,
  app: GitHubApp,
  answer: Parameters<GitHubAccount['finishSignIn']>[1],
  now: Date,
): Promise<GitHubGrant> {
  const signedIn = await call(web, {
    method: 'POST',
    path: '/login/oauth/access_token',
    body: {
      client_id: app.clientId,
      client_secret: app.clientSecret,
      code: answer.code,
      redirect_uri: answer.callback,
      code_verifier: answer.verifier,
    },
    answer: SIGNED_IN,
  });
  const expiresAt = new Date(now.getTime() + signedIn.expires_in * 1000);
  return { token: signedIn.access_token, expiresAt: expiresAt.toISOString() };
}
