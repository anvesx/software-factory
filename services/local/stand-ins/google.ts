/** Stands in for Google sign-in. It checks what Google checks: the client, its secret and the proof key. */
import { createHash, generateKeyPairSync } from 'node:crypto';
import { idToken } from '#connectors/login/google/fake-google.ts';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const published = { ...publicKey.export({ format: 'jwk' }), kid: 'key-1', alg: 'RS256' };

type Consent = { email: string; nonce: string; challenge: string };

/** What Google's own page does when `email` presses Continue: sends them back with a code. */
export function continueAs(email: string, googlePage: URL): URL {
  const asked = (name: string) => googlePage.searchParams.get(name) ?? '';
  const consent: Consent = { email, nonce: asked('nonce'), challenge: asked('code_challenge') };
  const back = new URL(asked('redirect_uri'));
  back.searchParams.set('code', Buffer.from(JSON.stringify(consent)).toString('base64url'));
  back.searchParams.set('state', asked('state'));
  return back;
}

export async function googleSignIn(request: Request, url: URL): Promise<Response | undefined> {
  if (url.pathname === '/oauth2/v3/certs') return Response.json({ keys: [published] });
  if (url.pathname !== '/token') return undefined;
  return tokenFor(new URLSearchParams(await request.text()));
}

function tokenFor(form: URLSearchParams): Response {
  const code = Buffer.from(form.get('code') ?? '', 'base64url').toString();
  const { email, nonce, challenge } = JSON.parse(code) as Consent;
  const proof = createHash('sha256').update(form.get('code_verifier') ?? '');
  const known =
    form.get('client_id') === 'test-client' && form.get('client_secret') === 'test-secret';
  if (!known || proof.digest('base64url') !== challenge) {
    return Response.json({ error: 'invalid_grant' }, { status: 400 });
  }
  const claims = { sub: `google-${email}`, email, name: email.split('@')[0], nonce };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = idToken({ ...claims, exp }, {}, privateKey);
  return Response.json({ access_token: 'unused', token_type: 'Bearer', id_token: token });
}
