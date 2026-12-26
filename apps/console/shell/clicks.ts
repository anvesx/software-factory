// One click, read from the data attributes of docs/api.md, becomes one request or one change.
import type { Screen } from '../view.ts';
import type { Api } from './api.ts';
import type { Store } from './state.ts';

export type Pressed = {
  dataset: { do?: string; run?: string; value?: string; text?: string };
  disabled?: boolean;
};

export type Page = {
  api: Api;
  store: Store;
  /** The text box with this id, when the page has one. */
  box: (id: string) => { value: string } | null;
  /** Leaves for an address the server answers with a page, not data. */
  visit: (url: string) => void;
};

const ON_A_RUN = 'answer send-back approve-plan approve-merge pause resume stop'.split(' ');

/** Two buttons that would send the same request share a key. */
export function keyOf({ dataset }: Pressed): string {
  return JSON.stringify([dataset.do, dataset.run, dataset.value]);
}

export function makeClicks({ api, store, box, visit }: Page) {
  const running = new Set<string>();

  async function send(path: string, { value, text }: Pressed['dataset']) {
    const typed = text ? box(text) : null;
    const body = { ...(value && { value }), ...(typed && { text: typed.value }) };
    store.patch({ problem: null });
    await api.post(path, body);
    // Looked up again: a redraw while the request ran has replaced the box.
    const after = text ? box(text) : null;
    if (after) after.value = '';
    await store.refresh();
  }

  async function act(data: Pressed['dataset']) {
    const { do: what, run, value } = data;
    if (what === 'go') {
      store.close();
      store.patch({ screen: value as Screen });
    } else if (what === 'open' && run) await store.open(run);
    else if (what === 'close-problem') store.patch({ problem: null });
    else if (what === 'sign-in') {
      visit(value ? `/auth/start?as=${encodeURIComponent(value)}` : '/auth/start');
    } else if (what === 'sign-out') {
      await api.post('/auth/end');
      store.signedOut();
    } else if (what === 'start') await send('/api/runs', data);
    else if (what && run && ON_A_RUN.includes(what)) {
      await send(`/api/runs/${encodeURIComponent(run)}/${what}`, data);
    }
  }

  async function press(button: Pressed) {
    const key = keyOf(button);
    if (running.has(key)) return;
    running.add(key);
    button.disabled = true;
    try {
      await act(button.dataset);
    } catch (error) {
      store.fail(error);
    } finally {
      running.delete(key);
      button.disabled = false;
    }
  }

  return { press, isRunning: (button: Pressed) => running.has(keyOf(button)) };
}
