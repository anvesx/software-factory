/** What the people panel knows between two drawings. */
import type { Role } from '#contracts/api/console.ts';
import type { PeopleView } from '#contracts/api/people.ts';
import type { PersonEvent } from '#contracts/ports/accounts/people.ts';

export type PeopleState = {
  /** null until the server has answered. */
  view: PeopleView | null;
  /** The person whose role picker, switch and history are open. */
  picked: string | null;
  /** null while it is being read. */
  history: PersonEvent[] | null;
  /** The invitation being filled in. */
  email: string;
  role: Role;
};

export const noPeopleYet = (): PeopleState => ({
  ...{ view: null, picked: null, history: null, email: '', role: 'requester' },
});
