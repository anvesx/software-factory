/** Sign-in with Google: the OpenID Connect web server flow with PKCE. */
import { createHash } from 'node:crypto';
import type { Login, Person, SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { readIdToken } from './id-token.ts';

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';

function codeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function googleLogin(options: {
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
  allowedDomain?: string;
  now: () => Date;
  fetch?: typeof globalThis.fetch;
}): Login {
  const { clientId, clientSecret, redirectUrl, allowedDomain, now, fetch } = options;
  const fetcher = fetch ?? globalThis.fetch;

  async function exchange(code: string, attempt: SignInTry): Promise<Person> {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUrl,
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    });
    const answer = await fetcher(TOKEN, { method: 'POST', body });
    if (!answer.ok) throw new LoginRefused(`Google's token address answered ${answer.status}`);
    const { id_token } = (await answer.json()) as { id_token?: unknown };
    if (typeof id_token !== 'string') throw new LoginRefused('Google sent no id token');
    return readIdToken(id_token, {
      clientId,
      allowedDomain,
      now,
      fetch: fetcher,
      nonce: attempt.nonce,
    });
  }

  return {
    knownPeople: [],
    startUrl(attempt, loginHint?) {
      const url = new URL(AUTHORIZE);
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUrl,
        response_type: 'code',
        scope: 'openid email profile',
        state: attempt.state,
        nonce: attempt.nonce,
        code_challenge_method: 'S256',
        code_challenge: codeChallenge(attempt.verifier),
        ...(loginHint ? { login_hint: loginHint } : {}),
        ...(allowedDomain ? { hd: allowedDomain } : {}),
      });
      url.search = params.toString();
      return url.href;
    },
    async finish(callback, attempt) {
      if (callback.searchParams.get('state') !== attempt.state) {
        throw new LoginRefused('the state does not match');
      }
      if (callback.searchParams.has('error')) throw new LoginRefused('Google reported an error');
      const code = callback.searchParams.get('code');
      if (!code) throw new LoginRefused('the callback has no code');
      try {
        return await exchange(code, attempt);
      } catch (error) {
        if (error instanceof LoginRefused) throw error;
        throw new LoginRefused('the answer from Google could not be read');
      }
    },
  };
}
