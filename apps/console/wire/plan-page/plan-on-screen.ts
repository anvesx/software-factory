// The plan on screen: reads it again, sends one press about it, and says what went wrong.
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import type { Api } from '../accounts/api.ts';
import { Refusal } from '../accounts/api.ts';
import { OFFLINE } from '../sign-in/session.ts';
import type { Send } from './acts.ts';
import { byId } from './elements.ts';

type Page = { api: Api; runPath: string; draw(talk: PlanTalk): boolean; closeForm(): void };
type Screen = { shown: PlanTalk | null; trouble: boolean; asked: number };
type Press = { button: HTMLButtonElement; path: string; body: Parameters<Send>[2] };

export function planOnScreen(page: Page) {
  const screen: Screen = { shown: null, trouble: false, asked: 0 };
  const send: Send = (button, path, body) => sendPress(page, screen, { button, path, body });
  return {
    send,
    load: () => load(page, screen),
    mayTalk: () => screen.shown?.may.talk ?? false,
  };
}

/** Sends one press with the hash of the plan on screen, so nobody answers a plan they did not see. */
async function sendPress(page: Page, screen: Screen, press: Press): Promise<boolean> {
  const { button, path, body } = press;
  if (!screen.shown) return false;
  button.disabled = true;
  try {
    await page.api.post(`${page.runPath}/${path}`, body(screen.shown.planHash));
    say('');
    await load(page, screen);
    return true;
  } catch (problem) {
    say(sentenceOf(problem));
    return false;
  } finally {
    button.disabled = false;
  }
}

async function load(page: Page, screen: Screen): Promise<void> {
  screen.asked += 1;
  const turn = screen.asked;
  try {
    const talk = await page.api.get<PlanTalk>(`${page.runPath}/plan`);
    if (turn !== screen.asked) return; // A later question is on its way with a newer answer.
    showAnswer(page, screen, talk);
  } catch (problem) {
    if (turn !== screen.asked) return;
    screen.trouble = true;
    say(sentenceOf(problem));
  }
}

function showAnswer(page: Page, screen: Screen, talk: PlanTalk): void {
  screen.shown = talk;
  if (page.draw(talk)) say('The plan changed. This is the new one.');
  else if (screen.trouble) say('');
  if (!talk.may.talk) page.closeForm();
  screen.trouble = false;
}

export function say(words: string): void {
  byId('say', HTMLElement).textContent = words;
}

function sentenceOf(problem: unknown): string {
  return problem instanceof Refusal ? problem.message : OFFLINE;
}
