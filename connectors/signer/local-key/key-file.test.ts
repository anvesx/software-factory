/** Proves one private key is made, kept from other users and never replaced. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';
import { BrokenKey, UnsafeKey } from './key-file.ts';
import { localSigner } from './local-key.ts';

const tempDir = mkdtempSync(path.join(tmpdir(), 'key-file-test-'));
after(() => rmSync(tempDir, { recursive: true, force: true }));

test('A second start uses the same key', async () => {
  const keyFile = path.join(tempDir, 'k6', 'key');
  const script = `import { localSigner } from '#connectors/signer/local-key/local-key.ts';
    const signer = await localSigner({ keyFile: process.argv[1] });
    console.log((await signer.sign(0)).keyId);`;
  const args = ['--input-type=module', '-e', script, keyFile];
  const starts = Array.from({ length: 8 }, () => promisify(execFile)(process.execPath, args));
  const keyIds = new Set((await Promise.all(starts)).map((run) => run.stdout.trim()));
  assert.equal(statSync(keyFile).mode & 0o777, 0o600);
  assert.equal(statSync(path.dirname(keyFile)).mode & 0o777, 0o700);
  const later = await localSigner({ keyFile });
  assert.deepEqual([...keyIds], [(await later.sign(0)).keyId]);
  assert.deepEqual(readdirSync(path.dirname(keyFile)), ['key']);
});

test('A key file with mode 0644 is refused', async () => {
  const keyFile = path.join(tempDir, 'k7', 'key');
  await localSigner({ keyFile });
  chmodSync(keyFile, 0o644);
  await assert.rejects(() => localSigner({ keyFile }), UnsafeKey);
});

test('A broken key file is refused and left as it is', async () => {
  const keyFile = path.join(tempDir, 'broken');
  writeFileSync(keyFile, 'not a key', { mode: 0o600 });
  await assert.rejects(() => localSigner({ keyFile }), BrokenKey);
  assert.equal(readFileSync(keyFile, 'utf8'), 'not a key');
});
