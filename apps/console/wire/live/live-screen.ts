/** What the real console adds to the Live screen: tickets to start, and who the bar speaks to. */
import type { Command, Wire } from '../page.ts';
import { guard } from '../sign-in/guard.ts';
import type { ConsoleRun } from '../words/types.ts';
import { OVER, speak } from './steer.ts';

/** Adds real tickets and real questions to the Live screen. The rest of it is the design's. */
export function installLive(wire: Wire): void {
  const live = wire.app.routes.live;
  if (!live?.left || !live.cmd) throw new Error('The Live screen has no left list or command bar');
  const { left, cmd } = live;
  live.left = (...args) => left.apply(live, args) + ticketRows(wire);
  live.cmd = (...args): Command => {
    const usual = cmd.apply(live, args);
    return barFor(usual, wire.app.cur(), wire.app.MAC);
  };
  live.enter = (text) => speak(wire, text);
}

/** The command bar names who will read what is typed, so nobody speaks into nothing. */
function barFor(usual: Command, run: ConsoleRun | undefined, isMac: boolean): Command {
  if (run?.summary.waitingFor === 'answer') {
    const cl = 'The factory has a question for you';
    return { ...usual, cl, ph: 'Type your answer', big: 'Factory', quick: [] };
  }
  if (run && !OVER.includes(run.summary.status)) {
    const cl = 'Tell the builder';
    const quick = [
      'Keep the change smaller',
      'Explain what you are doing',
      'Add a test for the empty case',
    ];
    return { ...usual, cl, ph: 'Type a note for the builder', big: 'Builder', quick };
  }
  const cl = run ? 'This run is over' : 'No run is open';
  const ph = `Type a command, or press ${isMac ? 'Cmd' : 'Ctrl'} K`;
  return { ...usual, cl, ph, big: 'Nobody', quick: [] };
}

/** Tickets a person can start, in the same rows the design uses for runs. */
export function ticketRows(wire: Pick<Wire, 'tickets' | 'app'>): string {
  const ready = startable(wire);
  if (ready.length === 0) return '';
  const { esc } = wire.app;
  const rows = ready.map(
    ({ id, title }) =>
      `<button type="button" class="lrow" data-do="start:${esc(id)}" ` +
      `aria-label="${esc(`Start ${id}, ${guard(title)}`)}"><i class="dot"></i>` +
      `<span class="tt"><b>${esc(guard(title))}</b><small>${esc(id)} · Ready</small></span>` +
      '<span class="rt">start</span></button>',
  );
  return `<div class="lab"><span>Tickets ready to start</span><span>${ready.length}</span></div>${rows.join('')}`;
}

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
