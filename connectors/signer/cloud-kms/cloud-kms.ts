/** Signs records with a key that never leaves Cloud KMS, and verifies them with its public half. */
import { createPublicKey, type KeyObject, verify } from 'node:crypto';
import type { SignedRecord, Signer } from '#contracts/ports/signer.ts';
import { stableJson } from '#packages/fingerprint/fingerprint.ts';
import { CloudKmsFailed, type KmsOptions, kmsApi } from './kms-api.ts';

export { CloudKmsFailed };

// The name goes into a URL, so no part may hold a dot, slash, query or escape.
const KEY_VERSION =
  /^projects\/[\w-]+\/locations\/[\w-]+\/keyRings\/[\w-]+\/cryptoKeys\/[\w-]+\/cryptoKeyVersions\/\d+$/;

export async function cloudKmsSigner(
  options: KmsOptions & { keyVersion: string },
): Promise<Signer> {
  const { keyVersion } = options;
  if (!KEY_VERSION.test(keyVersion)) throw new CloudKmsFailed('not a key version name');
  const ask = kmsApi(options);
  const publicKey = readPublicKey(await ask(`${keyVersion}/publicKey`));

  const check = async (record: SignedRecord<unknown>): Promise<boolean> => {
    try {
      if (record.keyId !== keyVersion) return false;
      const signature = Buffer.from(record.signature, 'base64');
      // Node skips characters that are not base64, so only the exact text we would write passes.
      if (signature.toString('base64') !== record.signature) return false;
      return verify('sha256', Buffer.from(stableJson(record.payload)), publicKey, signature);
    } catch {
      // A wrong shape is bad input, and bad input is never verified.
      return false;
    }
  };

  return {
    async sign<T>(payload: T): Promise<SignedRecord<T>> {
      const data = dataOf(payload);
      const { signature } = await ask(`${keyVersion}:asymmetricSign`, { data });
      if (typeof signature !== 'string') throw new CloudKmsFailed('the answer had no signature');
      const record = { payload, keyId: keyVersion, signature };
      // A record that would fail later must fail now, before anyone relies on it.
      if (!(await check(record))) throw new CloudKmsFailed('the signature did not verify');
      return record;
    },
    verify: check,
  };
}

function dataOf(payload: unknown): string {
  try {
    return Buffer.from(stableJson(payload)).toString('base64');
  } catch {
    throw new CloudKmsFailed('the payload cannot be written as JSON');
  }
}

function readPublicKey({ algorithm, pem }: Record<string, unknown>): KeyObject {
  if (algorithm !== 'EC_SIGN_P256_SHA256') {
    throw new CloudKmsFailed('the key is not EC_SIGN_P256_SHA256');
  }
  try {
    return createPublicKey(String(pem));
  } catch {
    throw new CloudKmsFailed('the answer had no readable public key');
  }
}
