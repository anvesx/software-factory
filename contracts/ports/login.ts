/** Proves who a person is. Real use: Google. Tests: a named test person, on this machine only. */

export type Person = {
  /** The provider's own id for this account. It stays the same when the email changes. */
  subject: string;
  /** Lower case. */
  email: string;
  name: string;
};

/** One browser's try to sign in. It stays in that browser's cookie until the answer comes back. */
export type SignInTry = {
  /** Comes back in the address, and shows that the answer belongs to this browser. */
  state: string;
  /** Comes back inside the signed answer, so an old answer cannot be used again. */
  nonce: string;
  /** Sent only when the code is exchanged, so a stolen code is useless. */
  verifier: string;
};

export interface Login {
  /** People the sign-in page may offer by name. Empty when the provider asks who it is. */
  readonly knownPeople: string[];
  /** The address the browser goes to. */
  startUrl(attempt: SignInTry, loginHint?: string): string;
  /** Throws `LoginRefused` when the answer is not valid or the person is not allowed in. */
  finish(callback: URL, attempt: SignInTry): Promise<Person>;
}

export class LoginRefused extends Error {
  constructor(reason: string) {
    super(`Sign-in refused: ${reason}`);
    this.name = 'LoginRefused';
  }
}
