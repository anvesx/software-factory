/** What the page does when the server says no. */
import type { Wire } from '../page.ts';
import { guard } from '../sign-in/guard.ts';
import { Refusal } from './api.ts';

/** Shows what the server refused. Anything that is not a refusal is a bug, so it is thrown on. */
export function showRefusal(wire: Pick<Wire, 'app'>, error: unknown): void {
  if (!(error instanceof Refusal)) throw error;
  if (error.status === 401) signedOut(wire, 'Your session ended. Sign in again.');
  else wire.app.toast(guard(error.message), 'ember', 'stop');
}

/** Back to the sign-in screen, saying why. Runs go on without anyone watching. */
export function signedOut({ app }: Pick<Wire, 'app'>, msg: string): void {
  Object.assign(app.S, { auth: 'out', menu: false, palette: false, panel: null, si: { msg } });
  app.go('sign-in');
}
