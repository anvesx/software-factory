/** Cloud KMS's two answers for the tests, signed with a key made here. */
import { generateKeyPairSync, sign } from 'node:crypto';
import { cloudKmsSigner } from './cloud-kms.ts';

export const TOKEN = 'test-access-token';
export const KEY = 'projects/p/locations/l/keyRings/r/cryptoKeys/records/cryptoKeyVersions/1';

/** What replaces the normal answer to one of the two requests. */
type Answer = () => Promise<Response>;

export const never: Answer = () => new Promise(() => {});

export const newKey = () => generateKeyPairSync('ec', { namedCurve: 'P-256' });

export function fakeKms(answers: { key?: Answer; sign?: Answer } = {}, pair = newKey()) {
  const requests: string[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = `${init?.method ?? 'GET'} ${String(input)}`;
    requests.push(request);
    // The error body echoes the token, so a leak into our error would show.
    const auth = new Headers(init?.headers).get('authorization');
    if (auth !== `Bearer ${TOKEN}`) return new Response(`bad ${auth}`, { status: 401 });

    if (request === `GET https://cloudkms.googleapis.com/v1/${KEY}/publicKey`) {
      if (answers.key) return within(answers.key(), init?.signal);
      const pem = pair.publicKey.export({ type: 'spki', format: 'pem' });
      return Response.json({ name: KEY, algorithm: 'EC_SIGN_P256_SHA256', pem });
    }
    if (request === `POST https://cloudkms.googleapis.com/v1/${KEY}:asymmetricSign`) {
      if (answers.sign) return within(answers.sign(), init?.signal);
      const { data } = JSON.parse(String(init?.body));
      const signature = sign('sha256', Buffer.from(data, 'base64'), pair.privateKey);
      return Response.json({ name: KEY, signature: signature.toString('base64') });
    }
    throw new Error(`unexpected request: ${request}`);
  };
  const open = () =>
    cloudKmsSigner({ keyVersion: KEY, token: async () => TOKEN, fetch, timeoutMs: 50 });
  return { open, requests };
}

/** A real fetch rejects when its signal aborts, so the fake does too. */
function within(answer: Promise<Response>, signal?: AbortSignal | null): Promise<Response> {
  const aborted = new Promise<never>((_, reject) => {
    signal?.addEventListener('abort', () => reject(signal.reason));
  });
  return Promise.race([answer, aborted]);
}
