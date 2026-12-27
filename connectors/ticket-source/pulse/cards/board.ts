/** The cards of one project, asked for once when many questions come close together. */
import type { Api } from '../client/api.ts';
import type { Card } from './cards.ts';
import { cardsIn } from './cards.ts';

// The console asks every few seconds, once for each run, and Pulse sends the whole board each time.
const KEEP_MS = 5_000;

export function board(api: Api, projectId: string, now: () => number) {
  const path = `/api/tasks?projectId=${encodeURIComponent(projectId)}`;
  let kept: { at: number; cards: Promise<Card[]>; waiting: boolean } | undefined;
  let next: Promise<Card[]> | undefined;

  function ask(): Promise<Card[]> {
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
  }

  /** Waits for a question already sent, since its answer may be older than this call. */
  function askNext(sent: Promise<Card[]>): Promise<Card[]> {
    const askNow = () => {
      next = undefined;
      return ask();
    };
    next = sent.then(askNow, askNow);
    return next;
  }

  return {
    /** Cards at most a few seconds old. */
    recent(): Promise<Card[]> {
      return kept && (kept.waiting || now() - kept.at < KEEP_MS) ? kept.cards : ask();
    },
    /** Cards as they are after this call. Calls that wait together share one question. */
    fresh(): Promise<Card[]> {
      return next ?? (kept?.waiting ? askNext(kept.cards) : ask());
    },
    forget() {
      kept = undefined;
    },
  };
}
