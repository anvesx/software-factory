/** Proves who a person is. Cloud: Google. Local: a named test person, on this machine only. */

export type Person = { email: string; name: string };

export interface Login {
  /** People the sign-in page may offer by name. Empty when the provider asks who it is. */
  readonly knownPeople: string[];
  /** The address the browser goes to. `state` ties the answer to this browser. */
  startUrl(state: string, loginHint?: string): string;
  /** Throws `LoginRefused` when the answer is not valid or the person is not allowed in. */
  finish(callback: URL): Promise<Person>;
}

export class LoginRefused extends Error {
  constructor(reason: string) {
    super(`Sign-in refused: ${reason}`);
    this.name = 'LoginRefused';
  }
}
