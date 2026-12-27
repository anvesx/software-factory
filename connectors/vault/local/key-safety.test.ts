/** Tests for the local vault: key file safety and edge cases. */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chmod, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';
import { localVault } from './local-vault.ts';

let dir: string;
before(async () => {
  dir = join(tmpdir(), `vault-key-test-${Date.now()}`);
  await mkdir(dir, { recursive: true });
});
after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("two localVault calls at once on a missing key file open each other's text", async () => {
  const keyFile = join(dir, 'key-concurrent');
  const [vaultA, vaultB] = await Promise.all([localVault({ keyFile }), localVault({ keyFile })]);
  const sealedByA = await vaultA.seal('from-a', 'purpose-x');
  const sealedByB = await vaultB.seal('from-b', 'purpose-x');
  assert.equal(await vaultA.open(sealedByB, 'purpose-x'), 'from-b');
  assert.equal(await vaultB.open(sealedByA, 'purpose-x'), 'from-a');
});

test('fifty vaults started at once on a missing key file share one key', async () => {
  for (let round = 0; round < 20; round++) {
    const keyFile = join(dir, `key-crowd-${round}`);
    const vaults = await Promise.all(Array.from({ length: 50 }, () => localVault({ keyFile })));
    const sealed = await vaults[0]?.seal('shared', 'p');
    for (const vault of vaults) assert.equal(await vault.open(sealed ?? '', 'p'), 'shared');
    assert.equal((await stat(keyFile)).mode & 0o777, 0o600);
  }
  assert.deepEqual(
    (await readdir(dir)).filter((name) => !name.startsWith('key-')),
    [],
  );
});

test('changing any one character of sealed text is refused', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-every') });
  const sealed = await vault.seal('secret', 'p');
  for (let i = 0; i < sealed.length; i++) {
    const changed = `${sealed.slice(0, i)}${sealed[i] === 'A' ? 'B' : 'A'}${sealed.slice(i + 1)}`;
    await assert.rejects(vault.open(changed, 'p'), VaultFailed, `character ${i}`);
  }
});

test('a key file with mode 0644 is refused', async () => {
  const keyFile = join(dir, 'key-bad-perms');
  await writeFile(keyFile, randomBytes(32));
  await chmod(keyFile, 0o644);
  await assert.rejects(localVault({ keyFile }), VaultFailed);
});

test('a key file of wrong length throws VaultFailed', async () => {
  const keyFile = join(dir, 'key-wrong-length');
  await writeFile(keyFile, randomBytes(16));
  await chmod(keyFile, 0o600);
  await assert.rejects(localVault({ keyFile }), VaultFailed);
});

test('text that is not sealed text throws VaultFailed', async () => {
  const vault = await localVault({ keyFile: join(dir, 'key-f') });
  await assert.rejects(vault.open('not-valid', 'any-purpose'), VaultFailed);
});

test('a first start leaves only the key file behind', async () => {
  const own = join(dir, 'key-own-folder');
  await mkdir(own);
  await localVault({ keyFile: join(own, 'vault.key') });
  assert.deepEqual(await readdir(own), ['vault.key']);
});
