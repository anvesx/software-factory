/** Every run, one row each. Runs that wait for a person come first. */
import type { RunSummary } from '#contracts/api/console.ts';
import { esc, type View } from '../view.ts';
import { ago, STAGES, STATUS } from './words.ts';

const needsPerson = ({ waitingFor }: RunSummary): boolean =>
  waitingFor !== null && waitingFor !== 'slot';

const EMPTY =
  '<div class="glass empty"><div class="lab">Nothing running</div><h2>No runs yet</h2><p>Start a ticket from Tickets and its run shows up here, one stage at a time.</p></div>';

function row(run: RunSummary, on: boolean, now: Date): string {
  const { word, tone } = STATUS[run.status];
  const live = run.status === 'working' ? ' live' : '';
  const waits = needsPerson(run) ? ` · ${esc(run.waitingFor?.replace('-', ' '))}` : '';
  const tryPart = run.attempt > 1 ? `try ${esc(run.attempt)} · ` : '';
  const facts = `${esc(run.ticketId)} · ${STAGES[run.stage].name} · ${tryPart}${ago(run.updatedAt, now)}`;
  return `<button type="button" class="lrow${on ? ' on' : ''}" data-do="open" data-run="${esc(run.id)}"${on ? ' aria-current="true"' : ''}><i class="dot ${tone}${live}"></i><span class="tt"><b>${esc(run.title)}</b><small>${facts}</small></span><span class="rt">${word}${waits}</span></button>`;
}

export const makeRunsView =
  (now: () => Date): View =>
  ({ runs, selected }) => {
    if (runs.length === 0) return EMPTY;
    const at = now();
    const sorted = runs.toSorted((a, b) => Number(needsPerson(b)) - Number(needsPerson(a)));
    const rows = sorted.map((run) => row(run, run.id === selected?.id, at)).join('');
    return `<div class="runs"><div class="lab">Runs · ${runs.length}</div>${rows}</div>`;
  };

// The one wall-clock read; tests pass their own clock in.
export const runsView: View = makeRunsView(() => new Date());
