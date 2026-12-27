// The plan page: reads one plan, takes comments and questions about it, and approves it.
import { makeApi } from '../accounts/api.ts';
import { askSession, sayOnPage, sayWhenBroken } from '../sign-in/session.ts';
import { connectActs } from './acts.ts';
import { makeCommentForm, offerQuotes } from './forms.ts';
import { loadLibrary } from './library.ts';
import { planOnScreen, say } from './plan-on-screen.ts';
import { askToSignIn } from './sign-in.ts';
import { makeView } from './view.ts';

const EVERY_MS = 2000;
const api = makeApi((url, init) => fetch(url, init));
const runId = new URLSearchParams(location.search).get('run') ?? '';
const runPath = `/api/runs/${encodeURIComponent(runId)}`;

async function openPlan(): Promise<void> {
  const form = makeCommentForm();
  const draw = makeView({ toHtml: await loadLibrary(), startComment: form.open });
  const plan = planOnScreen({ api, runPath, draw, closeForm: form.close });
  connectActs(form, plan.send);
  offerQuotes(form, plan.mayTalk);
  for (;;) {
    if (!document.hidden) await plan.load();
    await pause();
  }
}

function pause(): Promise<void> {
  return new Promise((done) => setTimeout(done, EVERY_MS));
}

const { me, waiting } = await askSession(api, sayOnPage, pause);
if (me) await sayWhenBroken(openPlan(), sayOnPage);
else say(askToSignIn(waiting));
