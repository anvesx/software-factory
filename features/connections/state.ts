/** Sealed state for GitHub OAuth: kind, userId, verifier, expires. Valid for 15 minutes. */

import { NotAllowed } from '#contracts/api/http.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';

type StateKind = 'sign-in' | 'create-app';
type SealedState = { kind: StateKind; userId: string; verifier: string; expires: number };

const PURPOSE = 'github-state';
const LIFETIME_MS = 15 * 60_000;
const NOT_YOURS = 'This visit did not start from your account. Connect GitHub again.';

type Visit = Pick<SealedState, 'kind' | 'userId' | 'verifier'>;

export async function sealState(
  vault: Vault,
  { kind, userId, verifier }: Visit,
  now: Date,
): Promise<string> {
  const expires = now.getTime() + LIFETIME_MS;
  return vault.seal(JSON.stringify({ kind, userId, verifier, expires }), PURPOSE);
}

export async function openState(
  vault: Vault,
  sealed: string,
  expected: Pick<Visit, 'kind' | 'userId'>,
  now: Date,
): Promise<string> {
  let state: SealedState;
  try {
    state = JSON.parse(await vault.open(sealed, PURPOSE));
  } catch {
    throw new NotAllowed(NOT_YOURS);
  }
  if (state.kind !== expected.kind || state.userId !== expected.userId) {
    throw new NotAllowed(NOT_YOURS);
  }
  if (now.getTime() >= state.expires) {
    throw new NotAllowed('That visit to GitHub took too long. Connect GitHub again.');
  }
  return state.verifier;
}
