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
  const S = {
    sel: '',
    auth: 'in',
    feed: 'ok',
    route: 'live',
    note: 'open',
    confirm: 'stop',
    draft: '',
  };
  const runs = toConsoleRuns([run], run, stages);
  const right = { _sig: 'drawn' };
  const bar = { value: '' };
  const app = {
    S,
    DB: { runs },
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
  const api = {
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
  const wire = {
    ...{ app: app as unknown as App, api, stages, me: null, signInAs: [], tickets: [] },
    ...{ busy: false, refresh: async () => undefined },
  } as unknown as Wire;
  return { wire, sent, toasts, run, right, bar, S };
}

/** Lets everything already promised finish. */
export const settled = () => new Promise((done) => setImmediate(done));
