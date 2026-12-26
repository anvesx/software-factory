/** Proves only the holder of the key can make a record that verifies. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { localSigner } from './local-key.ts';

const tempDir = mkdtempSync(path.join(tmpdir(), 'local-key-test-'));
after(() => rmSync(tempDir, { recursive: true, force: true }));

test('A signed record verifies, also after it went through JSON', async () => {
  const keyFile = path.join(tempDir, 'k1', 'key');
  const signer = await localSigner({ keyFile });
  const record = await signer.sign({ action: 'approve', count: 1 });
  assert.equal(await signer.verify(record), true);
  const roundtripped = JSON.parse(JSON.stringify(record));
  assert.equal(await signer.verify(roundtripped), true);
});

test('The same payload with its keys in another order verifies', async () => {
  const signer = await localSigner({ keyFile: path.join(tempDir, 'k2', 'key') });
  const record = await signer.sign({ a: 1, b: { c: 2, d: 3 } });
  const reordered = { ...record, payload: { b: { d: 3, c: 2 }, a: 1 } };
  assert.equal(await signer.verify(reordered), true);
});

test('One changed character in the payload fails', async () => {
  const signer = await localSigner({ keyFile: path.join(tempDir, 'k3', 'key') });
  const record = await signer.sign({ text: 'approved' });
  assert.equal(await signer.verify({ ...record, payload: { text: 'approve' } }), false);
});

test('A record signed by another key fails, also when it claims our key id', async () => {
  const s1 = await localSigner({ keyFile: path.join(tempDir, 'k4a', 'key') });
  const s2 = await localSigner({ keyFile: path.join(tempDir, 'k4b', 'key') });
  const record = await s2.sign({ test: true });
  assert.equal(await s1.verify(record), false);
  const ourKeyId = (await s1.sign('')).keyId;
  assert.equal(await s1.verify({ ...record, keyId: ourKeyId }), false);
});

test('A signature that is not base64 returns false', async () => {
  const signer = await localSigner({ keyFile: path.join(tempDir, 'k5', 'key') });
  const record = await signer.sign({ ok: true });
  assert.equal(await signer.verify({ ...record, signature: 'not base64!' }), false);
  assert.equal(await signer.verify({ ...record, signature: `${record.signature}\n` }), false);
  for (const shape of [null, {}, { keyId: record.keyId, signature: record.signature }]) {
    assert.equal(await signer.verify(shape as never), false);
  }
});
