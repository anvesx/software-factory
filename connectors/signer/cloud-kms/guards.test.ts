/** The guards that a review could remove, or found missing, without another test failing. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CloudKmsFailed, cloudKmsSigner } from './cloud-kms.ts';
import { fakeKms, KEY, newKey, TOKEN } from './fake-kms.ts';

const pem = newKey().publicKey.export({ type: 'spki', format: 'pem' });
const opened = { name: KEY, algorithm: 'EC_SIGN_P256_SHA256', pem };

/** Opens against one fixed answer, and gives the error's text. */
async function openError(
  answer: () => Promise<Response>,
  token = async () => TOKEN,
): Promise<string> {
  const opening = cloudKmsSigner({ keyVersion: KEY, token, fetch: answer, timeoutMs: 50 });
  const error = await opening.then(
    () => assert.fail('the signer opened'),
    (reason) => reason,
  );
  assert.ok(error instanceof CloudKmsFailed, String(error));
  return String(error);
}

test('The reason is on the first line, the only one a paused run keeps', async () => {
  const body = JSON.stringify({ error: { message: 'Permission denied' } }, null, 2);
  const text = await openError(async () => new Response(body, { status: 403 }));
  assert.match(text.split('\n')[0] ?? '', /403.*Permission denied/);
});

test('No part of the token is in the error', async () => {
  const start = TOKEN.slice(0, 7);
  const bodies = [`<${TOKEN}${'x'.repeat(50)}`, 'a'.repeat(285) + TOKEN];
  for (const [index, body] of bodies.entries()) {
    const text = await openError(async () => new Response(body, { status: index ? 403 : 200 }));
    assert.ok(!text.includes(start), text);
  }
  const echo = async () => new Response(`denied ${TOKEN}`, { status: 403 });
  assert.ok(!(await openError(echo, async () => `${TOKEN}\n`)).includes(start));
  const broken = () => Promise.reject(new Error(TOKEN));
  assert.ok(!(await openError(echo, broken)).includes(start));
});

test('Opening fails in time when no access token arrives', { timeout: 2000 }, async () => {
  await openError(
    () => assert.fail('a request was made'),
    () => new Promise(() => {}),
  );
});

test('A refusal, or a key that cannot be read, does not open the signer', async () => {
  await openError(async () => Response.json(opened, { status: 500 }));
  await openError(async () => Response.json({ ...opened, pem: 'not a key' }));
});

test('A redirect is not followed, so the token goes nowhere else', async () => {
  let redirect: string | undefined;
  const fetch: typeof globalThis.fetch = async (_, init) => {
    redirect = init?.redirect;
    return Response.json(opened);
  };
  await cloudKmsSigner({ keyVersion: KEY, token: async () => TOKEN, fetch, timeoutMs: 50 });
  assert.equal(redirect, 'manual');
});

test('A payload that cannot be written, or a signature that is not text, fails', async () => {
  const signer = await fakeKms().open();
  await assert.rejects(signer.sign({ big: 1n }), CloudKmsFailed);
  const odd = await fakeKms({ sign: async () => Response.json({ signature: 5 }) }).open();
  await assert.rejects(odd.sign({ ok: true }), CloudKmsFailed);
});

test('A key name with something before or after it is refused before any request', async () => {
  const options = { token: async () => TOKEN, timeoutMs: 50 };
  const fetch = () => assert.fail('a request was made');
  for (const keyVersion of [`x/${KEY}`, `${KEY}/x`, `${KEY}?x`]) {
    const opening = cloudKmsSigner({ ...options, fetch, keyVersion });
    await assert.rejects(opening, /not a key version name/);
  }
});
