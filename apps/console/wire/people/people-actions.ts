/** The buttons in the people panel, and what each one asks of the server. */
import type { Role } from '#contracts/api/console.ts';
import type { HistoryView, PeopleView } from '#contracts/api/people.ts';
import type { UserChange } from '#contracts/ports/accounts/people.ts';
import { showRefusal } from '../accounts/refusal.ts';
import type { Handler, Wire } from '../page.ts';
import { send } from '../runs/run-actions.ts';
import type { PeopleState } from './state.ts';

type Parts = { wire: Wire; state: PeopleState; redraw: () => void };

export function peopleActions({ wire, state, redraw }: Parts): Record<string, Handler> {
  const personPath = (id: string) => `/api/people/${encodeURIComponent(id)}`;

  /** Drawing again replaces the box, so what was typed is remembered first. */
  const draw = () => {
    state.email = emailBox()?.value ?? state.email;
    redraw();
  };
  const emailBox = () => wire.app.$('invite-email') as HTMLInputElement | null;

  let lastRead = 0;
  const readPeople = async () => {
    const thisRead = ++lastRead;
    const view = await wire.api.get<PeopleView>('/api/people');
    if (thisRead !== lastRead) return; // A newer list was asked for while this was on its way.
    state.view = view;
    draw();
  };
  const readHistory = async (id: string) => {
    const { events } = await wire.api.get<HistoryView>(`${personPath(id)}/history`);
    if (state.picked !== id) return; // Someone else was picked while this was on its way.
    state.history = events;
    draw();
  };
  const orRefusal = (work: Promise<unknown>) =>
    void work.catch((error) => showRefusal(wire, error));

  const pick = async (id: string) => {
    const closing = state.picked === id;
    state.picked = closing ? null : id;
    state.history = null;
    draw();
    if (!closing) await readHistory(id);
  };
  const change = async (id: string, body: UserChange, done: string) => {
    if (!(await send(wire, { path: personPath(id), body, done }))) return;
    await readPeople();
    if (state.picked === id) await readHistory(id);
  };
  const invite = async () => {
    const box = emailBox();
    const email = box?.value.trim() ?? '';
    if (!box || email === '') {
      wire.app.toast('Write the email address first.', 'amber');
      return;
    }
    const body = { email, role: state.role };
    if (!(await send(wire, { path: '/api/people', body, done: `${email} can sign in now.` })))
      return;
    box.value = '';
    await readPeople();
  };

  return {
    people: () => orRefusal(readPeople()),
    person: (id) => orRefusal(pick(id)),
    prole: (arg) => {
      const [id = '', role] = arg.split(':');
      orRefusal(change(id, { role: role as Role }, `Role set to ${role}.`));
    },
    poff: (id) => orRefusal(change(id, { active: false }, 'Switched off.')),
    pon: (id) => orRefusal(change(id, { active: true }, 'Switched on.')),
    pinvrole: (role) => {
      state.role = role as Role;
      draw();
    },
    pinvite: () => orRefusal(invite()),
  };
}
