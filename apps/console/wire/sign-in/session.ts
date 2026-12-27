/** Asks the server who is here, and says on the page when it does not answer. */
import type { Api } from '../accounts/api.ts';
import type { SessionAnswer } from '../words/types.ts';

export const OFFLINE = 'The factory is not answering. This page keeps trying.';
export const NOT_LOADED = 'Part of this page did not load. Reload the page to try again.';

/** Nothing can be drawn before the server says who this is, so this asks until it does. */
export async function askSession(
  api: Pick<Api, 'get'>,
  say: (problem: string | null) => void,
  wait: () => Promise<void>,
): Promise<SessionAnswer> {
  for (;;) {
    try {
      const answer = await api.get<SessionAnswer>('/api/session');
      say(null);
      return answer;
    } catch {
      say(OFFLINE);
      await wait();
    }
  }
}

/** Says so while something the first page needs is taking too long. */
export async function sayWhenSlow<T>(
  work: Promise<T>,
  say: (problem: string | null) => void,
  afterMs = 2000,
): Promise<T> {
  const late = setTimeout(() => say(OFFLINE), afterMs);
  try {
    return await work;
  } finally {
    clearTimeout(late);
    say(null);
  }
}

/** Says so when the page cannot be finished. The error goes on, so the browser's log keeps the cause. */
export async function sayWhenBroken(
  work: Promise<void>,
  say: (problem: string) => void,
): Promise<void> {
  try {
    await work;
  } catch (problem) {
    say(NOT_LOADED);
    throw problem;
  }
}

/** The first page has nothing to show until the server has answered once, so this asks until then. */
export async function firstAnswer(
  ask: () => Promise<void>,
  isLost: () => boolean,
  wait: () => Promise<void>,
): Promise<void> {
  await ask();
  while (isLost()) {
    await wait();
    await ask();
  }
}

/** The design has no place for this yet: its own first screen needs the answer. */
export function sayOnPage(problem: string | null): void {
  document.getElementById('offline')?.remove();
  if (!problem) return;
  const box = document.createElement('p');
  Object.assign(box, { id: 'offline', textContent: problem });
  box.setAttribute('role', 'alert');
  document.body.append(box);
}
