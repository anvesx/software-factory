/** Proves that Google signed an id token, with the keys Google publishes. */
import type { webcrypto } from 'node:crypto';
import { createPublicKey, verify } from 'node:crypto';
import { LoginRefused } from '#contracts/ports/accounts/login.ts';

const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';

type PublishedKey = webcrypto.JsonWebKey & { kid?: string };

export async function checkSignature(token: string, fetch: typeof globalThis.fetch): Promise<void> {
  const [head = '', body = '', signature = '', ...rest] = token.split('.');
  if (rest.length > 0) throw new LoginRefused('the id token could not be read');
  const key = await publishedKey(keyName(head), fetch);
  const signed = verify(
    'RSA-SHA256',
    Buffer.from(`${head}.${body}`),
    createPublicKey({ key, format: 'jwk' }),
    Buffer.from(signature, 'base64url'),
  );
  if (!signed) throw new LoginRefused('the id token has a wrong signature');
}

/** The algorithm is fixed here: a token may not choose a weaker one for itself. */
function keyName(head: string): unknown {
  const { alg, kid } = JSON.parse(Buffer.from(head, 'base64url').toString('utf8'));
  if (alg !== 'RS256') throw new LoginRefused('the id token uses another algorithm than RS256');
  return kid;
}

async function publishedKey(kid: unknown, fetch: typeof globalThis.fetch): Promise<PublishedKey> {
  const answer = await fetch(KEYS);
  if (!answer.ok) throw new LoginRefused(`Google's key address answered ${answer.status}`);
  const { keys } = (await answer.json()) as { keys: PublishedKey[] };
  const key = keys.find((one) => one.kid === kid && one.kty === 'RSA');
  if (!key) throw new LoginRefused('the id token names a key Google does not publish');
  return key;
}
