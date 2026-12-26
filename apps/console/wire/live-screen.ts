import { answer } from './other-actions.ts';
import type { Command, Wire } from './page.ts';

const OVER = ['done', 'failed', 'stopped'];

/** Only what is worth starting: ready, every blocker closed, and no run on it already. */
export function startable(wire: Pick<Wire, 'tickets' | 'app'>) {
  const live = wire.app.DB.runs.filter(({ summary }) => !OVER.includes(summary.status));
  const taken = new Set(live.map(({ summary }) => summary.ticketId));
  const closed = new Set(wire.tickets.filter((one) => one.status === 'closed').map(({ id }) => id));
  return wire.tickets.filter(
    ({ id, status, blockedBy }) =>
      status === 'ready' && !taken.has(id) && blockedBy.every((blocker) => closed.has(blocker)),
  );
}

/** Tickets a person can start, in the same rows the design uses for runs. */
export function ticketRows(wire: Pick<Wire, 'tickets' | 'app'>): string {
  const ready = startable(wire);
  if (ready.length === 0) return '';
  const { esc } = wire.app;
  const rows = ready.map(
    ({ id, title }) =>
      `<button type="button" class="lrow" data-do="start:${esc(id)}" ` +
      `aria-label="${esc(`Start ${id}, ${title}`)}"><i class="dot"></i>` +
      `<span class="tt"><b>${esc(title)}</b><small>${esc(id)} · Ready</small></span>` +
      '<span class="rt">start</span></button>',
  );
  return `<div class="lab"><span>Tickets ready to start</span><span>${ready.length}</span></div>${rows.join('')}`;
}

/** Adds real tickets and real questions to the Live screen. The rest of it is the design's. */
export function installLive(wire: Wire): void {
  const live = wire.app.routes.live;
  if (!live?.left || !live.cmd) throw new Error('The Live screen has no left list or command bar');
  const { left, cmd } = live;
  live.left = (...args) => left.apply(live, args) + ticketRows(wire);
  live.cmd = (...args): Command => {
    const usual = cmd.apply(live, args);
    if (wire.app.cur()?.summary.waitingFor !== 'answer') return usual;
    return { ...usual, cl: 'The factory has a question for you', ph: 'Type your answer' };
  };
  live.enter = (text) => answer(wire, text);
}
