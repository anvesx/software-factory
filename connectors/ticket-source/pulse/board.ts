/** The cards of one project, asked for once when many questions come close together. */
import type { Api } from './api.ts';
import { type Card, cardsIn } from './cards.ts';

// The console asks every few seconds, once for each run, and Pulse sends the whole board each time.
const KEEP_MS = 5_000;

export function board(api: Api, projectId: string, now: () => number) {
  let kept: { at: number; cards: Promise<Card[]>; waiting: boolean } | undefined;

  return {
    /** `fresh` refuses a kept answer, but still joins a question that is on its way. */
    cards(fresh = false): Promise<Card[]> {
      if (kept && (kept.waiting || (!fresh && now() - kept.at < KEEP_MS))) return kept.cards;
      const path = `/api/tasks?projectId=${encodeURIComponent(projectId)}`;
      const cards = api('GET', path).then((answer) => cardsIn(answer, path));
      const asked = { at: now(), cards, waiting: true };
      kept = asked;
      cards.then(
        () => {
          asked.waiting = false;
        },
        () => {
          if (kept === asked) kept = undefined;
        },
      );
      return cards;
    },
    forget() {
      kept = undefined;
    },
  };
}
