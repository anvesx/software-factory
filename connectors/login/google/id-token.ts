/** Checks a Google id token and says who it names. */
import type { webcrypto } from 'node:crypto';
import { createPublicKey, verify } from 'node:crypto';
import type { Person } from '#contracts/ports/accounts/login.ts';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';

const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS: unknown[] = ['https://accounts.google.com', 'accounts.google.com'];

type Published = webcrypto.JsonWebKey & { kid?: string };

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

export async function readIdToken(
  token: string,
  expected: {
    clientId: string;
    allowedDomain: string | undefined;
    now: () => Date;
    fetch: typeof globalThis.fetch;
    nonce: string;
  },
): Promise<Person> {
  const [head = '', body = '', signature = '', ...rest] = token.split('.');
  if (rest.length > 0) throw new LoginRefused('the id token could not be read');
  const { alg, kid } = decode(head);
  if (alg !== 'RS256') throw new LoginRefused('the id token uses another algorithm than RS256');

  const answer = await expected.fetch(KEYS);
  if (!answer.ok) throw new LoginRefused(`Google's key address answered ${answer.status}`);
  const { keys } = (await answer.json()) as { keys: Published[] };
  const jwk = keys.find((key) => key.kid === kid && key.kty === 'RSA');
  if (!jwk) throw new LoginRefused('the id token names a key Google does not publish');
  const signed = verify(
    'RSA-SHA256',
    Buffer.from(`${head}.${body}`),
    createPublicKey({ key: jwk, format: 'jwk' }),
    Buffer.from(signature, 'base64url'),
  );
  if (!signed) throw new LoginRefused('the id token has a wrong signature');

  const claims = decode(body);
  if (!ISSUERS.includes(claims.iss)) throw new LoginRefused('wrong issuer');
  if (claims.aud !== expected.clientId) throw new LoginRefused('wrong audience');
  const seconds = expected.now().getTime() / 1000;
  if (!(typeof claims.exp === 'number' && seconds < claims.exp)) {
    throw new LoginRefused('the id token has expired');
  }
  // Google's documentation shows this as a boolean in one place and a string in another.
  if (claims.email_verified !== true && claims.email_verified !== 'true') {
    throw new LoginRefused('the email address is not verified');
  }
  if (expected.allowedDomain && claims.hd !== expected.allowedDomain) {
    throw new LoginRefused('the account is not in the allowed domain');
  }
  if (typeof claims.nonce !== 'string' || !claims.nonce) {
    throw new LoginRefused('the id token has no nonce');
  }
  if (claims.nonce !== expected.nonce) throw new LoginRefused('the nonce does not match');
  const { sub, email, name } = claims;
  if (typeof sub !== 'string' || !sub) throw new LoginRefused('the id token has no subject');
  if (typeof email !== 'string' || !email) throw new LoginRefused('the id token has no email');
  // Google does not promise a name.
  return {
    subject: sub,
    email: email.toLowerCase(),
    name: typeof name === 'string' && name ? name : email,
  };
}
