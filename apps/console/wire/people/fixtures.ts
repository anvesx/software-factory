/** People for the panel's tests, and a page that remembers what was sent. */
import type { PeopleView } from '#contracts/api/people.ts';
import type { PersonEvent } from '#contracts/ports/accounts/people.ts';
import type { Refusal } from '../accounts/api.ts';
import { fakeWire } from '../fake-wire.ts';
import { peopleActions } from './people-actions.ts';
import { noPeopleYet } from './state.ts';

type Person = PeopleView['people'][number];

export const EVENT: PersonEvent = {
  ...{ at: '2026-12-20T12:00:00.000Z', by: 'boss@example.com', note: 'role set to approver' },
};

/** The panel's buttons, against a server that answers with these people. `refusal` meets every change. */
export function peoplePage(refusal?: Refusal) {
  const { wire, sent, toasts } = fakeWire(refusal);
  const state = noPeopleYet();
  const typed = { value: '' };
  const asked: string[] = [];
  const drawn: string[] = [];
  Object.assign(wire.app, { $: (id: string) => (id === 'invite-email' ? typed : null) });
  Object.assign(wire.api, {
    get: async (path: string) => {
      asked.push(path);
      return path.endsWith('/history') ? { events: [EVENT] } : { people: [person()] };
    },
  });
  // Drawing again replaces the box, so it holds only what the state remembers.
  const redraw = () => {
    typed.value = state.email;
    drawn.push(state.email);
  };
  const actions = peopleActions({ wire, state, redraw });
  const press = (name: string, arg = '') => actions[name]?.(arg);
  return { state, typed, asked, sent, toasts, drawn, press, actions };
}

export function person(changes: Partial<Person> = {}): Person {
  return {
    ...{ id: 'u-ana', email: 'ana@example.com', name: 'Ana Rao', role: 'approver', active: true },
    ...{ createdAt: '2026-12-01T12:00:00.000Z', lastSignInAt: '2026-12-24T12:00:00.000Z' },
    ...{ you: false, ...changes },
  };
}
