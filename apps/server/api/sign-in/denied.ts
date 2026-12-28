/** Why a sign-in was turned away: a fixed code for the sign-in page, and the reason for the log. */
import { LoginRefused } from '#contracts/ports/accounts/login.ts';
import { PersonExists } from '#contracts/ports/accounts/people.ts';

/** The sign-in page has one sentence for each of these. */
type Cause = 'expired' | 'refused' | 'disabled' | 'conflict';

export class Denied extends Error {
  override readonly name = 'Denied';
  readonly why: Cause;
  constructor(why: Cause) {
    super(`Sign-in denied: ${why}`);
    this.why = why;
  }
}

/** The page to land on. An error that is no refusal is thrown on: it is a fault of ours. */
export function deniedPage(error: unknown): string {
  const cause = causeOf(error);
  // PersonExists names somebody's email address, so only the login's own reason is logged.
  const reason = error instanceof LoginRefused ? ` ${JSON.stringify(error.message)}` : '';
  console.warn(`Sign-in denied: ${cause}${reason}`);
  return `/signin?denied=${cause}`;
}

function causeOf(error: unknown): Cause {
  if (error instanceof Denied) return error.why;
  if (error instanceof LoginRefused) return 'refused';
  if (error instanceof PersonExists) return 'conflict';
  throw error;
}
