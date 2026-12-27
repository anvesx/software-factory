/** A stand-in page and server, so the wire can be tested without a browser. */
import type { RunDetail } from '#contracts/api/console.ts';
import type { Refusal } from './accounts/api.ts';
import type { App, Wire } from './page.ts';
import { toConsoleRuns } from './runs/runs.ts';
import { detail, stages } from './runs/sample.ts';

/** A page and a server for tests: it keeps what was sent and what the person was told. */
export function fakeWire(refusal?: Refusal) {
  const sent: { path: string; body?: unknown }[] = [];
  const toasts: string[] = [];
  // One run for the list and its detail, so a test that changes it changes both.
  const run = detail({ planHash: 'plan-1', patchId: 'patch-1' });
  const { app, S, right, bar } = fakePage(run, toasts);
  const api = fakeServer(run, sent, refusal);
  const wire = {
    ...{ app: app as unknown as App, api, stages, me: null, signInAs: [], tickets: [] },
    ...{ busy: false, refresh: async () => undefined },
  } as unknown as Wire;
  return { wire, sent, toasts, run, right, bar, S };
}

function fakePage(run: RunDetail, toasts: string[]) {
  const S = {
    ...{ sel: '', auth: 'in', feed: 'ok', route: 'live' },
    ...{ note: 'open', confirm: 'stop', draft: '' },
  };
  const right = { _sig: 'drawn' };
  const bar = { value: '' };
  const app = {
    S,
    DB: { runs: toConsoleRuns([run], run, stages) },
    DO: {},
    routes: {},
    $: (id: string) => (id === 'cin' ? bar : right),
    esc: (text: string) => text.replaceAll('<', '&lt;'),
    cur: () => app.DB.runs.find((one) => one.id === S.sel) ?? app.DB.runs[0],
    toast: (text: string) => toasts.push(text),
    go: (route: string) => {
      S.route = route;
    },
    paint: () => undefined,
  };
  return { app, S, right, bar };
}

function fakeServer(run: RunDetail, sent: { path: string; body?: unknown }[], refusal?: Refusal) {
  return {
    get: async (path: string) => {
      if (refusal) throw refusal;
      if (path === '/api/runs') return [run];
      return path === '/api/tickets' ? [] : detail({});
    },
    post: async (path: string, body?: unknown) => {
      sent.push({ path, ...(body !== undefined && { body }) });
      if (refusal) throw refusal;
    },
  };
}

/** Lets everything already promised finish. */
export const settled = () => new Promise((done) => setImmediate(done));
