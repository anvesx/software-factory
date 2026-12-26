// What the console holds and how it is filled from the server. It redraws only on a change.
import type { AppState } from '../view.ts';
import { type Api, Refusal } from './api.ts';
import { readAll, readRuns } from './read.ts';

const SIGNED_OUT = { me: null, allowed: [], tickets: [], runs: [], selected: null };

export type Store = ReturnType<typeof makeStore>;

export function makeStore(api: Api, redraw: (state: AppState) => void) {
  const state: AppState = { screen: 'runs', signInAs: [], problem: null, ...SIGNED_OUT };
  let shown = '';
  let openId: string | null = null;
  let loaded = false;

  function patch(change: Partial<AppState>) {
    Object.assign(state, change);
    const now = JSON.stringify(state);
    if (now === shown) return;
    shown = now;
    redraw(state);
  }

  function signedOut() {
    openId = null;
    patch(SIGNED_OUT);
  }

  function fail(error: unknown) {
    if (!(error instanceof Refusal)) throw error;
    if (error.status === 401) signedOut();
    else patch({ problem: error.message });
  }

  async function refresh() {
    if (!state.me) return;
    const id = openId;
    try {
      const change = await readRuns(api, id);
      // The person may have opened another run, or signed out, while this was on its way.
      if (state.me && id === openId) patch(change);
    } catch (error) {
      fail(error);
    }
  }

  async function load() {
    try {
      const change = await readAll(api);
      patch(change.me ? change : { ...SIGNED_OUT, ...change });
      loaded = true;
    } catch (error) {
      fail(error);
    }
  }

  function close() {
    openId = null;
    patch({ selected: null });
  }

  async function open(id: string) {
    openId = id;
    patch({ screen: 'runs', selected: null });
    await refresh();
  }

  return { state, patch, fail, signedOut, load, open, close, refresh, isLoaded: () => loaded };
}
