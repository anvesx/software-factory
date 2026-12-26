/** The same promises as the local signer, kept with a key that stays in Google. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakeKms, KEY } from './fake-kms.ts';

test('A signed record verifies, also after it went through JSON', async () => {
  const signer = await fakeKms().open();
  const record = await signer.sign({ action: 'approve', count: 1 });
  assert.equal(record.keyId, KEY);
  assert.equal(await signer.verify(record), true);
  assert.equal(await signer.verify(JSON.parse(JSON.stringify(record))), true);
});

test('A record still verifies in a program started later', async () => {
  const kms = fakeKms();
  const record = await (await kms.open()).sign({ ok: true });
  assert.equal(await (await kms.open()).verify(record), true);
});

test('The same payload with its keys in another order verifies', async () => {
  const signer = await fakeKms().open();
  const record = await signer.sign({ a: 1, b: { c: 2, d: 3 } });
  const reordered = { ...record, payload: { b: { d: 3, c: 2 }, a: 1 } };
  assert.equal(await signer.verify(reordered), true);
});

test('Text outside ASCII is signed as it is', async () => {
  const signer = await fakeKms().open();
  const record = await signer.sign({ text: 'नमस्ते 👋' });
  assert.equal(await signer.verify(record), true);
});

test('One changed character in the payload, the key id or the signature fails', async () => {
  const signer = await fakeKms().open();
  const record = await signer.sign({ text: 'approved' });
  const first = record.signature.startsWith('M') ? 'N' : 'M';
  assert.equal(await signer.verify({ ...record, payload: { text: 'approve' } }), false);
  assert.equal(await signer.verify({ ...record, keyId: KEY.replace(/1$/, '2') }), false);
  const signature = first + record.signature.slice(1);
  assert.equal(await signer.verify({ ...record, signature }), false);
});

test('A record signed by another key fails, though it claims our key id', async () => {
  const ours = await fakeKms().open();
  const record = await (await fakeKms().open()).sign({ test: true });
  assert.equal(record.keyId, KEY);
  assert.equal(await ours.verify(record), false);
});

test('A signature that is not base64, or a wrong shape, returns false', async () => {
  const signer = await fakeKms().open();
  const record = await signer.sign({ ok: true });
  assert.equal(await signer.verify({ ...record, signature: 'not base64!' }), false);
  assert.equal(await signer.verify({ ...record, signature: `${record.signature}\n` }), false);
  for (const shape of [null, {}, { keyId: KEY, signature: record.signature }]) {
    assert.equal(await signer.verify(shape as never), false);
  }
});
