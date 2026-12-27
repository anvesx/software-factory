/** The buttons in the people panel, and what each one asks of the server. */
import type { Role } from '#contracts/api/console.ts';
import type { UserChange } from '#contracts/ports/accounts/people.ts';
import { showRefusal } from '../accounts/refusal.ts';
import type { Handler } from '../page.ts';
import { send } from '../runs/run-actions.ts';
import type { Parts } from './people-reads.ts';
import { emailBox, peopleReads, personPath } from './people-reads.ts';

type Panel = Parts & { reads: ReturnType<typeof peopleReads> };
type Change = { id: string; body: UserChange; done: string };

export function peopleActions(parts: Parts): Record<string, Handler> {
  const panel: Panel = { ...parts, reads: peopleReads(parts) };
  const { wire, state, reads } = panel;
  const orRefusal = (work: Promise<unknown>) =>
    void work.catch((error) => showRefusal(wire, error));
  const set = (change: Change) => orRefusal(apply(panel, change));
  return {
    people: () => orRefusal(reads.people()),
    person: (id) => orRefusal(pick(panel, id)),
    prole: (arg) => {
      const [id = '', role] = arg.split(':');
      set({ id, body: { role: role as Role }, done: `Role set to ${role}.` });
    },
    poff: (id) => set({ id, body: { active: false }, done: 'Switched off.' }),
    pon: (id) => set({ id, body: { active: true }, done: 'Switched on.' }),
    pinvrole: (role) => {
      state.role = role as Role;
      reads.draw();
    },
    pinvite: () => orRefusal(invite(panel)),
  };
}

async function apply({ wire, state, reads }: Panel, { id, body, done }: Change): Promise<void> {
  if (!(await send(wire, { path: personPath(id), body, done }))) return;
  await reads.people();
  if (state.picked === id) await reads.history(id);
}

/** Picking the open person again closes them. */
async function pick({ state, reads }: Panel, id: string): Promise<void> {
  const closing = state.picked === id;
  state.picked = closing ? null : id;
  state.history = null;
  reads.draw();
  if (!closing) await reads.history(id);
}

async function invite({ wire, state, reads }: Panel): Promise<void> {
  const box = emailBox(wire);
  const email = box?.value.trim() ?? '';
  if (!box || email === '') {
    wire.app.toast('Write the email address first.', 'amber');
    return;
  }
  const body = { email, role: state.role };
  if (!(await send(wire, { path: '/api/people', body, done: `${email} can sign in now.` }))) return;
  box.value = '';
  await reads.people();
}
