/** Who is signed in. Kept in the database, so a restart signs nobody out. */
import type { User } from './people.ts';

/** 12 hours: how long one sign-in lasts, in the database and in the browser. */
export const SESSION_SECONDS = 12 * 60 * 60;

export interface Sessions {
  /** Returns the secret for the cookie. Only a hash of it is stored. */
  start(userId: string): Promise<string>;
  /** The user as they are now, so a changed role counts at once. Null when ended, expired or turned off. */
  find(secret: string): Promise<User | null>;
  end(secret: string): Promise<void>;
  endAll(userId: string): Promise<void>;
}
