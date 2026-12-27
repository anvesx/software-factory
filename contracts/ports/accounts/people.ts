/** Who may use the factory, and as what. An admin changes it in the console, or in the table. */
import type { Role } from '../../api/console.ts';
import type { Person } from './login.ts';

export type User = {
  id: string;
  /** Lower case. No two users share one. */
  email: string;
  /** Null until the first sign-in. */
  name: string | null;
  /** Null: this person has signed in, but nobody has let them in yet. */
  role: Role | null;
  active: boolean;
  createdAt: string;
  lastSignInAt: string | null;
};

export type UserChange = { role?: Role; active?: boolean };
export type PersonEvent = { at: string; by: string; note: string };

export interface People {
  list(): Promise<User[]>;
  get(id: string): Promise<User | null>;
  /**
   * Finds the user by `subject`, else by an email that no account has used yet, else adds one with
   * no role. Throws `PersonExists` when the email belongs to a different account.
   */
  signIn(person: Person): Promise<User>;
  /** Adds a person before their first sign-in. Throws `PersonExists`. */
  invite(email: string, role: Role, by: string): Promise<User>;
  /** Throws `NoSuchPerson`, or `LastAdmin` when no active admin would be left. */
  change(id: string, change: UserChange, by: string): Promise<User>;
  /** Every invite, first sign-in and change, oldest first. */
  history(id: string): Promise<PersonEvent[]>;
}

export class PersonExists extends Error {
  override readonly name = 'PersonExists';
  constructor(email: string) {
    super(`${email} is already in the list`);
  }
}

export class NoSuchPerson extends Error {
  override readonly name = 'NoSuchPerson';
  constructor() {
    super('This person is not in the list');
  }
}

export class LastAdmin extends Error {
  override readonly name = 'LastAdmin';
  constructor() {
    super('The factory needs at least one active admin');
  }
}
