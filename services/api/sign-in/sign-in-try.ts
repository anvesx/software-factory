/** Packs a started sign-in into a cookie value and reads it back. */
import { z } from 'zod';
import type { SignInTry } from '#contracts/ports/accounts/login.ts';

const text = z.string().min(1);
const signInTry = z.object({ state: text, nonce: text, verifier: text });

export function writeTry(attempt: SignInTry): string {
  return Buffer.from(JSON.stringify(attempt)).toString('base64url');
}

/** Gives null for a cookie that is missing or not one of ours. */
export function readTry(value: string | undefined): SignInTry | null {
  if (!value) return null;
  try {
    return signInTry.parse(JSON.parse(Buffer.from(value, 'base64url').toString()));
  } catch {
    return null;
  }
}
