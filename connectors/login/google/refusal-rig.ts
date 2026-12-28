/** Shared setup for the refusal tests: one sign-in try, and what a safe refusal looks like. */
import type { SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { SECRET } from './fake-google.ts';

export const A: SignInTry = { state: 's', nonce: 'n', verifier: 'v' };
/** Every token here is good but for one thing, so the reason must name that thing. */
export const refused = (why: string) => (e: unknown) =>
  e instanceof LoginRefused && e.message.includes(why) && !e.message.includes(SECRET);
