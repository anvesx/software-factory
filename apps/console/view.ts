/** What every console view shares. A view turns the state into HTML; clicks travel as `data-do` attributes. */
import type { Action } from '#contracts/api/actions.ts';
import type { Me, RunDetail, RunSummary } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/ticket-source.ts';

export type Screen = 'runs' | 'tickets';

export type AppState = {
  screen: Screen;
  /** Names the sign-in page may offer. Only a local test sign-in has any. */
  signInAs: string[];
  /** Null means nobody is signed in. */
  me: Me | null;
  /** What this person's role allows. The server checks again on every request. */
  allowed: Action[];
  tickets: Ticket[];
  runs: RunSummary[];
  selected: RunDetail | null;
  /** The last refused request, in the server's words. */
  problem: string | null;
};

export type View = (state: AppState) => string;

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Every value that did not come from this folder's own code goes through here. */
export function esc(text: unknown): string {
  return String(text).replace(/[&<>"']/g, (char) => ENTITIES[char] ?? char);
}
