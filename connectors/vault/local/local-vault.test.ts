/** Tests for the local vault: sealing and opening secrets with a key file. */
import assert from 'node:assert/strict';
import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { localVault } from './local-vault.ts';

let dir: string;
before(async () => {
  dir = join(tmpdir(), `vault-test-${Date.now()}`);
  await mkdir(dir, { recursive: true });
});
after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('what is sealed opens again, including an empty text', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-a') });
  const sealed = await vault.seal('', 'test-purpose');
  assert.equal(await vault.open(sealed, 'test-purpose'), '');
});

test('what is sealed opens again, including text in Hindi', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-hindi') });
  const hindi = 'यह एक परीक्षा है';
  const sealed = await vault.seal(hindi, 'hindi-test');
  assert.equal(await vault.open(sealed, 'hindi-test'), hindi);
});

test('the same text sealed twice differs', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-b') });
  const text = 'secret-value';
  const first = await vault.seal(text, 'purpose-a');
  const second = await vault.seal(text, 'purpose-a');
  assert.notEqual(first, second);
  assert.equal(await vault.open(first, 'purpose-a'), text);
  assert.equal(await vault.open(second, 'purpose-a'), text);
});

test('one changed character is refused', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-c') });
  const sealed = await vault.seal('original', 'purpose');
  const tampered = `${sealed.slice(0, -4)}XXXX`;
  await assert.rejects(vault.open(tampered, 'purpose'), VaultFailed);
});

test('another purpose is refused', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-d') });
  const sealed = await vault.seal('secret', 'purpose-one');
  await assert.rejects(vault.open(sealed, 'purpose-two'), VaultFailed);
});

test('another key is refused', async () => {
  const vaultA = await localVault({ keyFile: join(dir, 'key-e1') });
  const vaultB = await localVault({ keyFile: join(dir, 'key-e2') });
  const sealed = await vaultA.seal('secret', 'shared-purpose');
  await assert.rejects(vaultB.open(sealed, 'shared-purpose'), VaultFailed);
});
