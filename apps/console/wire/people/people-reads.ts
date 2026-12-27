/** Reads people and one person's history into the panel, and draws what came back. */
import type { HistoryView, PeopleView } from '#contracts/api/people.ts';
import type { Wire } from '../page.ts';
import type { PeopleState } from './state.ts';

export type Parts = { wire: Wire; state: PeopleState; redraw: () => void };

export function peopleReads({ wire, state, redraw }: Parts) {
  /** Drawing again replaces the box, so what was typed is remembered first. */
  const draw = () => {
    state.email = emailBox(wire)?.value ?? state.email;
    redraw();
  };
  let lastRead = 0;
  const people = async () => {
    const thisRead = ++lastRead;
    const view = await wire.api.get<PeopleView>('/api/people');
    if (thisRead !== lastRead) return; // A newer list was asked for while this was on its way.
    state.view = view;
    draw();
  };
  const history = async (id: string) => {
    const { events } = await wire.api.get<HistoryView>(`${personPath(id)}/history`);
    if (state.picked !== id) return; // Someone else was picked while this was on its way.
    state.history = events;
    draw();
  };
  return { draw, people, history };
}

export function emailBox(wire: Wire): HTMLInputElement | null {
  return wire.app.$('invite-email') as HTMLInputElement | null;
}

export function personPath(id: string): string {
  return `/api/people/${encodeURIComponent(id)}`;
}
