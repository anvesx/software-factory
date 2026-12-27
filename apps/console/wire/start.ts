import { installAccounts } from './accounts.ts';
import { makeApi } from './api.ts';
import type { AccountsApp } from './design-panels.ts';
import { installLogic, type Page, signIn } from './install.ts';
import { installLive } from './live-screen.ts';
import { honestActions, pageActions } from './other-actions.ts';
import type { Wire } from './page.ts';
import { installPlanPanel } from './plan-panel.ts';
import { makeRefresh } from './refresh.ts';
import { planToReturnTo } from './return-to.ts';
import { runActions } from './run-actions.ts';
import { installSeams } from './seams.ts';
import { askSession, firstAnswer, sayOnPage, sayWhenSlow } from './session.ts';

const EVERY_MS = 2000;

const page = globalThis as unknown as Page;

function addScript(src: string): Promise<void> {
  return new Promise((loaded, failed) => {
    const script = document.createElement('script');
    Object.assign(script, { src, onload: () => loaded(), onerror: () => failed(new Error(src)) });
    document.body.append(script);
  });
}

const pause = () => new Promise<void>((done) => setTimeout(done, EVERY_MS));

async function start(): Promise<void> {
  const app = page.App;
  const api = makeApi((url, init) => fetch(url, init));
  const { me, signInAs, waiting } = await sayWhenSlow(askSession(api, sayOnPage, pause), sayOnPage);
  const plan = me ? planToReturnTo(sessionStorage) : null;
  if (plan) return location.replace(plan);
  const stages = page.Logic.STAGE;
  const wire: Wire = {
    ...{ app, api, stages, me, signInAs, tickets: [], busy: false },
    refresh: async () => undefined,
  };
  installLogic(page);
  installSeams(app, { signInAs, waiting });
  installLive(wire);
  signIn(wire);
  Object.assign(app.S, { speed: 1, t: Date.now() / 1000, sel: '' });
  wire.refresh = makeRefresh(wire);
  const pick = app.DO.sel;
  Object.assign(app.DO, honestActions(wire), runActions(wire), pageActions(wire), {
    sel: (id: string) => {
      pick?.(id);
      void wire.refresh();
    },
  });
  app.GATED.start = 'start';
  const first = firstAnswer(wire.refresh, () => app.S.feed === 'lost', pause);
  await sayWhenSlow(first, sayOnPage);
  // The design's last script draws the page, so it runs once there is something true to draw.
  await addScript('panels.js');
  installPlanPanel(app as AccountsApp);
  const lookAgain = me ? installAccounts(wire) : null;
  setInterval(() => {
    app.S.t = Date.now() / 1000;
    if (document.hidden) return;
    void wire.refresh();
    void lookAgain?.();
  }, EVERY_MS);
}

void start();
