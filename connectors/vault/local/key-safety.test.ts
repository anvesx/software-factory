/** Tests for the local vault: key file safety and edge cases. */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chmod, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { localVault } from './local-vault.ts';
import { keyFile, setUp, tearDown } from './vault-rig.ts';

before(setUp);
after(tearDown);

test("two localVault calls at once on a missing key file open each other's text", async () => {
  const file = keyFile('key-concurrent');
  const [vaultA, vaultB] = await Promise.all([
    localVault({ keyFile: file }),
    localVault({ keyFile: file }),
  ]);
  const sealedByA = await vaultA.seal('from-a', 'purpose-x');
  const sealedByB = await vaultB.seal('from-b', 'purpose-x');
  assert.equal(await vaultA.open(sealedByB, 'purpose-x'), 'from-b');
  assert.equal(await vaultB.open(sealedByA, 'purpose-x'), 'from-a');
});

test('fifty vaults started at once on a missing key file share one key', async () => {
  for (let round = 0; round < 20; round++) {
    const file = keyFile(`key-crowd-${round}`);
    const vaults = await Promise.all(
      Array.from({ length: 50 }, () => localVault({ keyFile: file })),
    );
    const sealed = await vaults[0]?.seal('shared', 'p');
    for (const vault of vaults) assert.equal(await vault.open(sealed ?? '', 'p'), 'shared');
    assert.equal((await stat(file)).mode & 0o777, 0o600);
  }
  const names = await readdir(dirname(keyFile('any')));
  assert.deepEqual(
    names.filter((name) => !name.startsWith('key-')),
    [],
    'no half-written key file is left behind',
  );
});

test('changing any one character of sealed text is refused', async () => {
  const vault = await localVault({ keyFile: keyFile('key-every') });
  const sealed = await vault.seal('secret', 'p');
  for (let i = 0; i < sealed.length; i++) {
    const changed = `${sealed.slice(0, i)}${sealed[i] === 'A' ? 'B' : 'A'}${sealed.slice(i + 1)}`;
    await assert.rejects(vault.open(changed, 'p'), VaultFailed, `character ${i}`);
  }
});

test('a key file with mode 0644 is refused', async () => {
  const file = keyFile('key-bad-perms');
  await writeFile(file, randomBytes(32));
  await chmod(file, 0o644);
  await assert.rejects(localVault({ keyFile: file }), VaultFailed);
});

test('a key file of wrong length throws VaultFailed', async () => {
  const file = keyFile('key-wrong-length');
  await writeFile(file, randomBytes(16));
  await chmod(file, 0o600);
  await assert.rejects(localVault({ keyFile: file }), VaultFailed);
});

test('text that is not sealed text throws VaultFailed', async () => {
  const vault = await localVault({ keyFile: keyFile('key-f') });
  await assert.rejects(vault.open('not-valid', 'any-purpose'), VaultFailed);
});

test('a first start leaves only the key file behind', async () => {
  const own = keyFile('key-own-folder');
  await mkdir(own);
  await localVault({ keyFile: join(own, 'vault.key') });
  assert.deepEqual(await readdir(own), ['vault.key']);
});
