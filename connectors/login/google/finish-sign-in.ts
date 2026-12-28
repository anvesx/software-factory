/** The second half of the sign-in: from Google's callback to the person it names. */
import type { Person, SignInTry } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { readIdToken } from './id-token/id-token.ts';
import type { GoogleSettings } from './settings.ts';

const TOKEN = 'https://oauth2.googleapis.com/token';

export async function finishSignIn(
  settings: GoogleSettings,
  callback: URL,
  attempt: SignInTry,
): Promise<Person> {
  const code = readCode(callback, attempt);
  try {
    const idToken = await exchange(settings, code, attempt);
    return await readIdToken(idToken, attempt.nonce, settings);
  } catch (error) {
    if (error instanceof LoginRefused) throw error;
    throw new LoginRefused('the answer from Google could not be read');
  }
}

function readCode({ searchParams }: URL, attempt: SignInTry): string {
  if (searchParams.get('state') !== attempt.state) {
    throw new LoginRefused('the state does not match');
  }
  if (searchParams.has('error')) throw new LoginRefused('Google reported an error');
  const code = searchParams.get('code');
  if (!code) throw new LoginRefused('the callback has no code');
  return code;
}

/** Trades the one-time code for the id token. */
async function exchange(
  settings: GoogleSettings,
  code: string,
  attempt: SignInTry,
): Promise<string> {
  const body = new URLSearchParams({
    code,
    client_id: settings.clientId,
    client_secret: settings.clientSecret,
    redirect_uri: settings.redirectUrl,
    grant_type: 'authorization_code',
    code_verifier: attempt.verifier,
  });
  const answer = await settings.fetch(TOKEN, { method: 'POST', body });
  if (!answer.ok) throw new LoginRefused(`Google's token address answered ${answer.status}`);
  const { id_token } = (await answer.json()) as { id_token?: unknown };
  if (typeof id_token !== 'string') throw new LoginRefused('Google sent no id token');
  return id_token;
}
