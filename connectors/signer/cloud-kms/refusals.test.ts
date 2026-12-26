/** When Cloud KMS fails, nothing is signed and the error says why without the token. */
import assert from 'node:assert/strict';
import { sign } from 'node:crypto';
import { test } from 'node:test';
import { CloudKmsFailed, cloudKmsSigner } from './cloud-kms.ts';
import { fakeKms, KEY, never, newKey, TOKEN } from './fake-kms.ts';

const failed = (error: unknown) => {
  assert.ok(error instanceof CloudKmsFailed, String(error));
  assert.ok(!String(error).includes(TOKEN), 'the error repeats the token');
  return true;
};

const badAnswers: [string, () => Promise<Response>][] = [
  ['refuses', async () => new Response(`denied Bearer ${TOKEN}`, { status: 403 })],
  ['does not answer', never],
  ['cannot be reached', async () => Promise.reject(new TypeError(`fetch failed ${TOKEN}`))],
  ['answers without JSON', async () => new Response(`<html>${TOKEN}`)],
  ['answers without the field', async () => Response.json({ name: KEY })],
  ['answers null', async () => Response.json(null)],
];

for (const [what, answer] of badAnswers) {
  test(`The signer does not open when Cloud KMS ${what}`, async () => {
    await assert.rejects(fakeKms({ key: answer }).open(), failed);
  });

  test(`Nothing is signed when Cloud KMS ${what}`, async () => {
    const signer = await fakeKms({ sign: answer }).open();
    await assert.rejects(signer.sign({ ok: true }), failed);
  });
}

test('A signature that our own key does not verify is never handed out', async () => {
  const wrong = sign('sha256', Buffer.from('other text'), newKey().privateKey);
  const answer = async () => Response.json({ name: KEY, signature: wrong.toString('base64') });
  const signer = await fakeKms({ sign: answer }).open();
  await assert.rejects(signer.sign({ ok: true }), failed);
});

test('A key of another kind is refused at the start', async () => {
  const pem = newKey().publicKey.export({ type: 'spki', format: 'pem' });
  const answer = async () => Response.json({ name: KEY, algorithm: 'EC_SIGN_P384_SHA384', pem });
  await assert.rejects(fakeKms({ key: answer }).open(), failed);
});

test('A key version name that is not one is refused before any request', async () => {
  for (const keyVersion of [
    '',
    'records',
    `${KEY}/../2`,
    KEY.replace(/\/cryptoKeyVersions.*/, ''),
  ]) {
    const fetch = () => assert.fail('a request was made');
    const token = async () => TOKEN;
    await assert.rejects(cloudKmsSigner({ keyVersion, token, fetch, timeoutMs: 50 }), failed);
  }
});

test('Verifying asks Cloud KMS nothing', async () => {
  const kms = fakeKms();
  const signer = await kms.open();
  const record = await signer.sign({ ok: true });
  const before = kms.requests.length;
  await signer.verify(record);
  assert.equal(kms.requests.length, before);
});
