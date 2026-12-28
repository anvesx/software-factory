/** Tests for the local vault: sealing and opening secrets with a key file. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { localVault } from './local-vault.ts';
import { keyFile, setUp, tearDown } from './vault-rig.ts';

before(setUp);
after(tearDown);

test('what is sealed opens again, including an empty text', async () => {
  const vault = await localVault({ keyFile: keyFile('key-a') });
  const sealed = await vault.seal('', 'test-purpose');
  assert.equal(await vault.open(sealed, 'test-purpose'), '');
});

test('what is sealed opens again, including text in Hindi', async () => {
  const vault = await localVault({ keyFile: keyFile('key-hindi') });
  const hindi = 'यह एक परीक्षा है';
  const sealed = await vault.seal(hindi, 'hindi-test');
  assert.equal(await vault.open(sealed, 'hindi-test'), hindi);
});

test('the same text sealed twice differs', async () => {
  const vault = await localVault({ keyFile: keyFile('key-b') });
  const text = 'secret-value';
  const first = await vault.seal(text, 'purpose-a');
  const second = await vault.seal(text, 'purpose-a');
  assert.notEqual(first, second);
  assert.equal(await vault.open(first, 'purpose-a'), text);
  assert.equal(await vault.open(second, 'purpose-a'), text);
});

test('one changed character is refused', async () => {
  const vault = await localVault({ keyFile: keyFile('key-c') });
  const sealed = await vault.seal('original', 'purpose');
  const tampered = `${sealed.slice(0, -4)}XXXX`;
  await assert.rejects(vault.open(tampered, 'purpose'), VaultFailed);
});

test('another purpose is refused', async () => {
  const vault = await localVault({ keyFile: keyFile('key-d') });
  const sealed = await vault.seal('secret', 'purpose-one');
  await assert.rejects(vault.open(sealed, 'purpose-two'), VaultFailed);
});

test('another key is refused', async () => {
  const vaultA = await localVault({ keyFile: keyFile('key-e1') });
  const vaultB = await localVault({ keyFile: keyFile('key-e2') });
  const sealed = await vaultA.seal('secret', 'shared-purpose');
  await assert.rejects(vaultB.open(sealed, 'shared-purpose'), VaultFailed);
});
