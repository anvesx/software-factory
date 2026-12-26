/** Who is signed in. Kept in the database, so a restart signs nobody out. */
import type { User } from './people.ts';

export interface Sessions {
  /** Returns the secret for the cookie. Only a hash of it is stored. */
  start(userId: string): Promise<string>;
  /** The user as they are now, so a changed role counts at once. Null when ended, expired or turned off. */
  find(secret: string): Promise<User | null>;
  end(secret: string): Promise<void>;
  endAll(userId: string): Promise<void>;
}
