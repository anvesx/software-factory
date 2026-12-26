/** Locks secrets before they are stored. Local: a key file. Cloud: Google KMS. */

export interface Vault {
  /** `purpose` says what the secret is for, such as `pulse-token:<user id>`. Opening needs the same. */
  seal(secret: string, purpose: string): Promise<string>;
  /** Throws `VaultFailed` when the text was changed, or was sealed for something else. */
  open(sealed: string, purpose: string): Promise<string>;
}

export class VaultFailed extends Error {
  override readonly name = 'VaultFailed';
  constructor() {
    super('A stored secret could not be opened. Connect the service again');
  }
}
