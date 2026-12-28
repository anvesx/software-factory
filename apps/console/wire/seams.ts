/** Puts every text the design's scripts are about to show through the wording rules. */
import { wrapStreams } from './live/streams.ts';
import type { App, Route } from './page.ts';
import { honestChip } from './rules/rules-blank.ts';
import { factsOf } from './runs/facts.ts';
import type { SignInFacts } from './sign-in/sign-in.ts';
import { signInPicker } from './sign-in/sign-in.ts';
import { honest, honestAll } from './words/words.ts';

const BOXES = 'head right left chips orbcap panel palette menu banner'.split(' ');

/** Puts the wording rules between the design's scripts and the screen, without touching either. */
export function installSeams(app: App, signIn: SignInFacts): void {
  const facts = () => factsOf(app.cur(), app.DB.runs);
  const show = (html: string) =>
    app.S.route === 'sign-in'
      ? signInPicker(honest(html, facts()), signIn)
      : honest(html, facts(), app.S.route);
  for (const id of BOXES) filterWrites(app.$(id), show);
  for (const [name, route] of Object.entries(app.routes)) {
    wrapRoute(name, route, (value) => honestAll(value, facts(), name));
  }
  const toasts = app.$('toasts');
  toasts.appendChild = <T extends Node>(toast: T): T => {
    if (toast instanceof HTMLElement) toast.innerHTML = honest(toast.innerHTML, facts());
    return Node.prototype.appendChild.call(toasts, toast) as T;
  };
}

/** Rewrites what is about to be shown in one box. The design's script still decides when. */
export function filterWrites(box: HTMLElement, filter: (html: string) => string): void {
  const own = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  Object.defineProperty(box, 'innerHTML', {
    configurable: true,
    get: () => own?.get?.call(box),
    set: (html: string) => own?.set?.call(box, filter(html)),
  });
}

function wrapRoute(name: string, route: Route, say: <T>(value: T) => T): void {
  const { tiles, chips, cmd } = route;
  wrapStreams(route);
  if (cmd) route.cmd = (...args) => say(cmd.apply(route, args));
  route.tiles = (...args) => say(tiles.apply(route, args));
  if (chips) {
    route.chips = (...args) => say(chips.apply(route, args)).map((chip) => honestChip(chip, name));
  }
}
