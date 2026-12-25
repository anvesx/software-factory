/** Sign-in with Google: the OpenID Connect web server flow. */
import { type Login, LoginRefused, type Person } from '#contracts/ports/login.ts';
import { readIdToken } from './id-token.ts';

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN = 'https://oauth2.googleapis.com/token';

export function googleLogin(options: {
  clientId: string;
  clientSecret: string;
  redirectUrl: string;
  allowedDomain?: string;
  now: () => Date;
  fetch?: typeof globalThis.fetch;
}): Login {
  const { clientId, clientSecret, redirectUrl, allowedDomain } = options;
  const fetch = options.fetch ?? globalThis.fetch;

  async function exchange(code: string): Promise<Person> {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUrl,
      grant_type: 'authorization_code',
    });
    const answer = await fetch(TOKEN, { method: 'POST', body });
    if (!answer.ok) throw new LoginRefused(`Google's token address answered ${answer.status}`);
    const { id_token } = (await answer.json()) as { id_token?: unknown };
    if (typeof id_token !== 'string') throw new LoginRefused('Google sent no id token');
    return readIdToken(id_token, { ...options, fetch });
  }

  return {
    knownPeople: [],
    startUrl(state, loginHint) {
      const url = new URL(AUTHORIZE);
      url.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUrl,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        ...(loginHint ? { login_hint: loginHint } : {}),
        ...(allowedDomain ? { hd: allowedDomain } : {}),
      }).toString();
      return url.href;
    },
    // The web server checks `state` before it calls this; the callback's `state` is not read here.
    async finish(callback) {
      if (callback.searchParams.has('error')) throw new LoginRefused('Google reported an error');
      const code = callback.searchParams.get('code');
      if (!code) throw new LoginRefused('the callback has no code');
      try {
        return await exchange(code);
      } catch (error) {
        if (error instanceof LoginRefused) throw error;
        // The cause is dropped on purpose: it can quote the answer, which holds tokens.
        throw new LoginRefused('the answer from Google could not be read');
      }
    },
  };
}
