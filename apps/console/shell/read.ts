// The reads of docs/api.md, each answered as the part of the state it fills.
import type { Action } from '#contracts/api/actions.ts';
import type { Me, RunDetail, RunSummary } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';
import type { Api } from './api.ts';

/** What docs/api.md says `/api/session` answers; contracts has no type for it. */
type Session = { me: Me | null; allowed: Action[]; signInAs: string[] };

/** The session, and the tickets and runs when somebody is signed in. */
export async function readAll(api: Api) {
  const session = await api.get<Session>('/api/session');
  if (!session.me) return session;
  const [tickets, runs] = await Promise.all([
    api.get<Ticket[]>('/api/tickets'),
    api.get<RunSummary[]>('/api/runs'),
  ]);
  return { ...session, tickets, runs };
}

export async function readRuns(api: Api, openId: string | null) {
  const [runs, selected] = await Promise.all([
    api.get<RunSummary[]>('/api/runs'),
    openId ? api.get<RunDetail>(`/api/runs/${encodeURIComponent(openId)}`) : null,
  ]);
  return { runs, selected };
}
