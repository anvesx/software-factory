/** Sign-in with Google: the OpenID Connect web server flow with PKCE. */
import { createHash } from 'node:crypto';
import type { Login, SignInTry } from '#contracts/ports/accounts/login.ts';
import { finishSignIn } from './finish-sign-in.ts';
import type { GoogleSettings } from './settings.ts';

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';

/** Without a limit, a sign-in would hang for as long as Google does. */
const WAIT_MS = 15_000;

export function googleLogin(
  options: Omit<GoogleSettings, 'fetch'> & Partial<Pick<GoogleSettings, 'fetch'>>,
): Login {
  const settings = { ...options, fetch: withDeadline(options.fetch ?? globalThis.fetch) };
  return {
    knownPeople: [],
    startUrl: (attempt, loginHint) => startUrl(settings, attempt, loginHint),
    finish: (callback, attempt) => finishSignIn(settings, callback, attempt),
  };
}

function withDeadline(fetch: typeof globalThis.fetch): typeof globalThis.fetch {
  return (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(WAIT_MS) });
}

function startUrl(settings: GoogleSettings, attempt: SignInTry, loginHint?: string): string {
  const url = new URL(AUTHORIZE);
  const params = new URLSearchParams({
    client_id: settings.clientId,
    redirect_uri: settings.redirectUrl,
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    // Else Google reuses its one open account, and a refused person can never pick another.
    prompt: 'select_account',
    code_challenge_method: 'S256',
    code_challenge: codeChallenge(attempt.verifier),
    ...(loginHint ? { login_hint: loginHint } : {}),
    ...(settings.allowedDomain ? { hd: settings.allowedDomain } : {}),
  });
  url.search = params.toString();
  return url.href;
}

function codeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}
