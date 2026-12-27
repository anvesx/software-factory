/** Asks GitHub whose account a finished sign-in belongs to. */
import { z } from 'zod';
import type { GitHubGrant, GitHubPerson } from '#contracts/ports/accounts/connections.ts';
import type { GitHubServer } from '../call.ts';
import { call } from '../call.ts';

const PERSON = z.object({ id: z.number(), login: z.string() });

export function whoIs(api: GitHubServer, { token }: GitHubGrant): Promise<GitHubPerson> {
  return call(api, { method: 'GET', path: '/user', token, answer: PERSON });
}
