// The plan page: reads one plan, takes comments and questions about it, and approves it.
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { makeApi, Refusal } from '../accounts/api.ts';
import { askSession, OFFLINE, sayOnPage } from '../sign-in/session.ts';
import type { Send } from './acts.ts';
import { connectActs } from './acts.ts';
import { byId } from './elements.ts';
import { makeCommentForm, offerQuotes } from './forms.ts';
import { loadLibrary } from './library.ts';
import { askToSignIn } from './sign-in.ts';
import { makeView } from './view.ts';

const EVERY_MS = 2000;
const api = makeApi((url, init) => fetch(url, init));
const runId = new URLSearchParams(location.search).get('run') ?? '';
const runPath = `/api/runs/${encodeURIComponent(runId)}`;
const pause = () => new Promise<void>((done) => setTimeout(done, EVERY_MS));

function say(words: string): void {
  byId('say', HTMLElement).textContent = words;
}

const sentenceOf = (problem: unknown) => (problem instanceof Refusal ? problem.message : OFFLINE);

async function openPlan(): Promise<void> {
  const form = makeCommentForm();
  const draw = makeView({ toHtml: await loadLibrary(), startComment: form.open });
  let shown: PlanTalk | null = null;
  let trouble = false;
  let asked = 0;

  const load = async () => {
    asked += 1;
    const turn = asked;
    try {
      const talk = await api.get<PlanTalk>(`${runPath}/plan`);
      if (turn !== asked) return; // A later question is on its way with a newer answer.
      shown = talk;
      if (draw(shown)) say('The plan changed. This is the new one.');
      else if (trouble) say('');
      if (!shown.may.talk) form.close();
      trouble = false;
    } catch (problem) {
      if (turn !== asked) return;
      trouble = true;
      say(sentenceOf(problem));
    }
  };

  /** Sends one press with the hash of the plan on screen, so nobody answers a plan they did not see. */
  const send: Send = async (button, path, body) => {
    if (!shown) return false;
    button.disabled = true;
    try {
      await api.post(`${runPath}/${path}`, body(shown.planHash));
      say('');
      await load();
      return true;
    } catch (problem) {
      say(sentenceOf(problem));
      return false;
    } finally {
      button.disabled = false;
    }
  };

  connectActs(form, send);
  offerQuotes(form, () => shown?.may.talk ?? false);
  for (;;) {
    if (!document.hidden) await load();
    await pause();
  }
}

const { me, waiting } = await askSession(api, sayOnPage, pause);
if (me) await openPlan();
else say(askToSignIn(waiting));
