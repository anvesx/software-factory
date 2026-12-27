/** A local vault using AES-256-GCM encryption with a key file. */
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { link, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import type { Vault } from '#contracts/ports/accounts/vault.ts';
import { VaultFailed } from '#contracts/ports/accounts/vault.ts';

const KEY_BYTES = 32;

export async function localVault({ keyFile }: { keyFile: string }): Promise<Vault> {
  const key = await loadOrCreateKey(keyFile);
  return {
    seal: async (secret, purpose) => {
      const nonce = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, nonce);
      cipher.setAAD(Buffer.from(purpose));
      const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
      const authTag = cipher.getAuthTag();
      return Buffer.concat([nonce, authTag, encrypted]).toString('base64');
    },
    open: async (sealed, purpose) => {
      try {
        const data = Buffer.from(sealed, 'base64');
        // Base64 ignores stray characters, so only the exact text that was sealed may pass.
        if (data.toString('base64') !== sealed) throw new VaultFailed();
        if (data.length < 28) throw new VaultFailed();
        const nonce = data.subarray(0, 12);
        const authTag = data.subarray(12, 28);
        const encrypted = data.subarray(28);
        const decipher = createDecipheriv('aes-256-gcm', key, nonce, { authTagLength: 16 });
        decipher.setAAD(Buffer.from(purpose));
        decipher.setAuthTag(authTag);
        const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
        return decrypted.toString('utf8');
      } catch {
        throw new VaultFailed();
      }
    },
  };
}

async function loadOrCreateKey(keyFile: string): Promise<Buffer> {
  const found = await readKey(keyFile);
  if (found) return found;
  // A hard link appears whole or not at all, so two starts at once never read half a key.
  const draft = `${keyFile}.${randomUUID()}`;
  await writeFile(draft, randomBytes(KEY_BYTES), { mode: 0o600, flag: 'wx' });
  try {
    await link(draft, keyFile);
  } catch (error) {
    if (codeOf(error) !== 'EEXIST') throw error;
  } finally {
    await unlink(draft);
  }
  const key = await readKey(keyFile);
  if (!key) throw new VaultFailed();
  return key;
}

async function readKey(keyFile: string): Promise<Buffer | null> {
  try {
    if ((await stat(keyFile)).mode & 0o077) throw new VaultFailed();
    const key = await readFile(keyFile);
    if (key.length !== KEY_BYTES) throw new VaultFailed();
    return key;
  } catch (error) {
    if (codeOf(error) === 'ENOENT') return null;
    throw error;
  }
}

const codeOf = (error: unknown) => (error as { code?: unknown }).code;
