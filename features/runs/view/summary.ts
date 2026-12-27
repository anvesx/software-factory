/** One run as the console lists it, with the events it was read from. */
import type { RunStatus, RunSummary } from '#contracts/api/console.ts';
import type { RunEvent } from '#contracts/events/run-event.ts';
import type { Run } from '#contracts/handoff/run.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { withStages } from './timeline.ts';

/** `Run` has no requester, so starting a run saves one event under the person's name. */
export const STARTED = 'Run started';
export const ASSIGNED = 'Started because the card was assigned';

export async function summarize(store: RunStore, tickets: TicketSource | null, run: Run) {
  // A missing or unreadable ticket, or a source that is down, must not hide the runs.
  const ticket = tickets ? await tickets.get(run.ticketId).catch(() => undefined) : undefined;
  const events = await store.events(run.id);
  const moments = withStages(events);
  const summary: RunSummary = {
    id: run.id,
    ticketId: run.ticketId,
    title: ticket?.title ?? run.ticketId,
    type: ticket?.type ?? 'unknown',
    repo: run.repo,
    requester: requesterIn(events) ?? ticket?.requester ?? 'unknown',
    state: run.state,
    stage: moments.at(-1)?.stage ?? 'intake',
    status: statusOf(run),
    waitingFor: run.waitingFor,
    attempt: run.attempt,
    version: run.version,
    updatedAt: run.updatedAt,
  };
  return { summary, moments };
}

function requesterIn(events: RunEvent[]): string | undefined {
  return events.find((e) => (e.note === STARTED || e.note === ASSIGNED) && e.from === e.to)?.actor;
}

function statusOf({ state, waitingFor }: Run): RunStatus {
  if (waitingFor === 'answer' || waitingFor?.endsWith('-approval')) return 'waiting';
  if (state === 'paused' || state === 'failed') return state;
  if (state === 'cancelled') return 'stopped';
  return state === 'closed' ? 'done' : 'working';
}
