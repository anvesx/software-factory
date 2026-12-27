/** Keeps the private key in a file that only its owner can read, and makes it only once. */
import type { KeyObject } from 'node:crypto';
import { createPrivateKey, generateKeyPairSync, randomUUID } from 'node:crypto';
import {
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

export class UnsafeKey extends Error {
  override name = 'UnsafeKey';
}

export class BrokenKey extends Error {
  override name = 'BrokenKey';
}

/** Publishes a whole key or nothing, so a start running beside us never reads half a file. */
function createKeyOnce(keyFile: string): void {
  mkdirSync(path.dirname(keyFile), { recursive: true, mode: 0o700 });
  const draft = `${keyFile}.${randomUUID()}`;
  const { privateKey } = generateKeyPairSync('ed25519');
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  writeFileSync(draft, pem, { flag: 'wx', mode: 0o600 });
  try {
    // Unlike rename, link never replaces a key that is already there.
    linkSync(draft, keyFile);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  } finally {
    rmSync(draft);
  }
}

export function loadOrCreateKey(keyFile: string): KeyObject {
  if (!existsSync(keyFile)) createKeyOnce(keyFile);
  if ((statSync(keyFile).mode & 0o077) !== 0) {
    throw new UnsafeKey(`Others can read ${keyFile}. Run: chmod 600 ${keyFile}`);
  }
  const pem = readFileSync(keyFile);
  try {
    const key = createPrivateKey(pem);
    if (key.asymmetricKeyType === 'ed25519') return key;
  } catch (cause) {
    throw new BrokenKey(`${keyFile} is not a private key`, { cause });
  }
  throw new BrokenKey(`${keyFile} is not an ed25519 key`);
}
