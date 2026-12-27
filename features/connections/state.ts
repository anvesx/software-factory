/** Sealed state for GitHub OAuth: kind, userId, verifier, expires. Valid for 15 minutes. */

import { NotAllowed } from '#contracts/api/http.ts';
import type { Vault } from '#contracts/ports/accounts/vault.ts';

type StateKind = 'sign-in' | 'create-app';
type SealedState = { kind: StateKind; userId: string; verifier: string; expires: number };

const PURPOSE = 'github-state';
const LIFETIME_MS = 15 * 60_000;

export async function sealState(
  vault: Vault,
  kind: StateKind,
  userId: string,
  verifier: string,
  now: Date,
): Promise<string> {
  const expires = now.getTime() + LIFETIME_MS;
  return vault.seal(JSON.stringify({ kind, userId, verifier, expires }), PURPOSE);
}

export async function openState(
  vault: Vault,
  sealed: string,
  expectedKind: StateKind,
  userId: string,
  now: Date,
): Promise<string> {
  let state: SealedState;
  try {
    state = JSON.parse(await vault.open(sealed, PURPOSE));
  } catch {
    throw new NotAllowed('This visit did not start from your account. Connect GitHub again.');
  }
  if (state.kind !== expectedKind || state.userId !== userId) {
    throw new NotAllowed('This visit did not start from your account. Connect GitHub again.');
  }
  if (now.getTime() >= state.expires) {
    throw new NotAllowed('That visit to GitHub took too long. Connect GitHub again.');
  }
  return state.verifier;
}
