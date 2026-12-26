import type { Api } from './api.ts';
import type { SessionAnswer } from './types.ts';

export const OFFLINE = 'The factory is not answering. This page tries again every 2 seconds.';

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

/** The design has no place for this yet: its own first screen needs the answer. */
export function sayOnPage(problem: string | null): void {
  document.getElementById('offline')?.remove();
  if (!problem) return;
  const box = document.createElement('p');
  Object.assign(box, { id: 'offline', textContent: problem });
  box.setAttribute('role', 'alert');
  document.body.append(box);
}
