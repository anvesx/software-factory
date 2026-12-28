/** Google's token and key answers for the tests, signed with a key made here. */
import type { KeyObject } from 'node:crypto';
import { generateKeyPairSync, sign } from 'node:crypto';
import { googleLogin } from './google.ts';

export const NOW = new Date('2026-01-15T10:00:00Z');
export const SECRET = 'test-client-secret';
export const CALLBACK = new URL('http://localhost/callback?code=test-code&state=s');

const pair = () => generateKeyPairSync('rsa', { modulusLength: 2048 });
const published = pair();
export const strangerKey = pair().privateKey;

export function idToken(claims: object = {}, header: object = {}, key?: KeyObject): string {
  const head = encode({ alg: 'RS256', kid: 'key-1', ...header });
  const body = encode({
    iss: 'https://accounts.google.com',
    aud: 'test-client',
    sub: '123',
    nonce: 'n',
    exp: NOW.getTime() / 1000 + 3600,
    email: 'ada@example.com',
    email_verified: true,
    name: 'Ada Lovelace',
    hd: 'example.com',
    ...claims,
  });
  const data = `${head}.${body}`;
  const signature = sign('RSA-SHA256', Buffer.from(data), key ?? published.privateKey);
  return `${data}.${signature.toString('base64url')}`;
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function fakeGoogle(token: string, tokenStatus = 200) {
  const posts: URLSearchParams[] = [];
  const signals: unknown[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    signals.push(init?.signal);
    init?.signal?.throwIfAborted();
    if (String(input) === 'https://www.googleapis.com/oauth2/v3/certs') {
      const jwk = published.publicKey.export({ format: 'jwk' });
      return Response.json({ keys: [{ ...jwk, kid: 'key-1', alg: 'RS256' }] });
    }
    if (String(input) !== 'https://oauth2.googleapis.com/token' || init?.method !== 'POST') {
      throw new Error(`unexpected request to ${String(input)}`);
    }
    posts.push(new URLSearchParams(String(init.body)));
    // The error body echoes the secrets, so a leak into the refusal would show.
    if (tokenStatus !== 200)
      return new Response(`bad ${SECRET} test-code`, { status: tokenStatus });
    return Response.json({ access_token: 'a', token_type: 'Bearer', id_token: token });
  };
  const login = googleLogin({
    clientId: 'test-client',
    clientSecret: SECRET,
    redirectUrl: 'http://localhost/callback',
    allowedDomain: 'example.com',
    now: () => NOW,
    fetch,
  });
  return { login, posts, signals };
}
