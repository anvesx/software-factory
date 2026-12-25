/** Signs approvals and test results so later steps never have to trust a message. */

export type SignedRecord<T> = { payload: T; keyId: string; signature: string };

export interface Signer {
  sign<T>(payload: T): Promise<SignedRecord<T>>;
  /** False when one byte of the payload, key id or signature changed. */
  verify(record: SignedRecord<unknown>): Promise<boolean>;
}
