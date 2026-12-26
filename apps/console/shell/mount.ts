// Puts the console on the page: the data loop, the redraw and the one click listener.
import type { AppState } from '../view.ts';
import { makeApi } from './api.ts';
import { backdrop } from './backdrop.ts';
import { makeClicks, type Pressed } from './clicks.ts';
import { put } from './keep.ts';
import { poll } from './poll.ts';
import { navHtml, screenHtml, type Views } from './screen.ts';
import { makeStore } from './state.ts';

const byId = (id: string) => {
  const found = document.getElementById(id);
  if (!found) throw new Error(`index.html has no element with id ${id}`);
  return found;
};

export function mountConsole(views: Views): void {
  const api = makeApi((url, init) => window.fetch(url, init));
  const layout = backdrop();
  const store = makeStore(api, draw);
  const clicks = makeClicks({
    api,
    store,
    box: (id) => document.getElementById(id) as HTMLInputElement | null,
    visit: (url) => window.location.assign(url),
  });

  /** A button stays off while its request runs, also when a redraw has made it anew. */
  function holdBusy() {
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-do]')) {
      const running = clicks.isRunning(button as Pressed);
      if (!running && !button.dataset.busy) continue;
      button.disabled = running;
      if (running) button.dataset.busy = 'yes';
      else delete button.dataset.busy;
    }
  }

  function draw(state: AppState) {
    const name = state.me ? state.screen : 'sign-in';
    document.body.classList.remove('r-sign-in', 'r-runs', 'r-tickets');
    document.body.classList.add(`r-${name}`);
    const titles = { 'sign-in': 'Sign in', runs: 'Runs', tickets: 'Tickets' };
    document.title = `${titles[name]} · Factory console`;
    layout(state.me !== null);
    put(byId('nav'), navHtml(state));
    byId('top').hidden = !state.me;
    put(byId('views'), screenHtml(state, views), `${name} ${state.selected?.id ?? ''}`);
    byId('problem').textContent = state.problem ?? '';
    byId('banner').hidden = !state.problem;
    holdBusy();
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-do]') : null;
    if (!(target instanceof HTMLElement)) return;
    event.preventDefault();
    void clicks.press(target as Pressed & HTMLElement).finally(holdBusy);
    holdBusy();
  });

  const compact = () => {
    document.body.classList.toggle('compact', window.innerWidth < 900);
    layout(store.state.me !== null);
  };
  window.addEventListener('resize', compact);
  compact();

  poll(
    store,
    (ms, run) => window.setInterval(run, ms),
    () => document.hidden,
  );
  void store.load();
}
