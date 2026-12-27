import type { Me } from '#contracts/api/console.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import type { Api } from './accounts/api.ts';
import type { ConsoleRun, Stages } from './words/types.ts';

/** The parts of the design's own scripts that the wire touches, named the way they name them. */
export type Handler = (arg: string, element?: HTMLElement) => void;
export type Command = {
  icon: string;
  cl: string;
  ph: string;
  small: string;
  big: string;
  quick: string[];
};

/** What the agent streams box is drawn from. */
export type StreamView = { lanes: { lines: { text: string }[] }[] };

export type Route = {
  vm?: StreamView | null;
  live?(...args: unknown[]): void;
  tiles(...args: unknown[]): unknown[];
  chips?(...args: unknown[]): Record<string, unknown>[];
  left?(...args: unknown[]): string;
  cmd?(...args: unknown[]): Command;
  enter?(text: string): void;
};

/** What is on screen now. `sel` is the selected run's shown id. */
export type PageState = {
  t: number;
  speed: number;
  route: string;
  sel: string;
  note: string | null;
  confirm: string | null;
  draft: string;
  menu: boolean;
  palette: boolean;
  panel: unknown;
  auth: 'in' | 'out';
  feed: 'ok' | 'lost';
  role: string;
  si: { msg: string } | null;
};

export type App = {
  S: PageState;
  DB: { runs: ConsoleRun[] };
  D: { me: { name: string; initials: string; email: string; groups: string[] } };
  DO: Record<string, Handler>;
  GATED: Record<string, string>;
  routes: Record<string, Route>;
  MAC: boolean;
  panels?: unknown;
  $(id: string): HTMLElement;
  esc(text: string): string;
  cur(): ConsoleRun | undefined;
  toast(text: string, tone?: '' | 'amber' | 'ember', icon?: string): void;
  go(route: string): void;
  paint(): void;
};

/** Everything the connecting code shares: the page, the server, and what the server last said. */
export type Wire = {
  app: App;
  api: Api;
  stages: Stages;
  me: Me | null;
  signInAs: string[];
  tickets: Ticket[];
  /** An action is on its way, so a second click waits. */
  busy: boolean;
  refresh(): Promise<void>;
};
