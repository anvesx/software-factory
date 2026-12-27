/** Signs records with a local ed25519 key, so a record anyone else wrote does not verify. */
import { createHash, createPublicKey, sign, verify } from 'node:crypto';
import type { SignedRecord, Signer } from '#contracts/ports/guards/signer.ts';
import { stableJson } from '#packages/fingerprint/fingerprint.ts';
import { loadOrCreateKey } from './key-file.ts';

export async function localSigner(options: { keyFile: string }): Promise<Signer> {
  const privateKey = loadOrCreateKey(options.keyFile);
  const publicKey = createPublicKey(privateKey);
  const der = publicKey.export({ type: 'spki', format: 'der' });
  const keyId = createHash('sha256').update(der).digest('hex').slice(0, 16);

  return {
    async sign<T>(payload: T): Promise<SignedRecord<T>> {
      const data = Buffer.from(stableJson(payload));
      return { payload, keyId, signature: sign(null, data, privateKey).toString('base64') };
    },
    async verify(record: SignedRecord<unknown>): Promise<boolean> {
      try {
        if (record.keyId !== keyId) return false;
        const signature = Buffer.from(record.signature, 'base64');
        // Node skips characters that are not base64, so only the exact text we would write passes.
        if (signature.toString('base64') !== record.signature) return false;
        return verify(null, Buffer.from(stableJson(record.payload)), publicKey, signature);
      } catch {
        // A wrong shape is bad input, and bad input is never verified.
        return false;
      }
    },
  };
}
