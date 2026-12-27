/** The buttons that are not about one run or one account, and the words typed as an answer. */
import { showRefusal, signedOut } from '../accounts/refusal.ts';
import type { Handler, Wire } from '../page.ts';
import { send } from '../runs/run-actions.ts';

const NOT_YET: Record<string, string> = {
  takeover: 'Version 1 cannot hand you the sandbox. Pause or stop the run instead.',
  handback: 'Version 1 cannot hand you the sandbox. Pause or stop the run instead.',
  ask: 'Version 1 cannot do this yet. Type a note for the builder in the bar.',
};
const NOT_ASKED =
  'The factory is not waiting for an answer, so nothing was sent. Your words are still in the bar.';
const NO_CONNECTORS =
  'This version connects only Pulse and GitHub. This system cannot be changed yet.';
const NO_ACCESS =
  'This version has no access requests to answer. An admin changes roles under Access.';
const CONNECTORS = ['cgo', 'csign', 'callow', 'csend', 'ctest', 'crenew', 'cdis', 'cdisyes'];
const ACCESS = ['rallow', 'ralways', 'rdeny', 'rdenyyes'];

/** Buttons the design has and version 1 of the server does not. They say so and do nothing. */
export function honestActions({ app }: Wire): Record<string, Handler> {
  const say = (text: string) => () => app.toast(text, 'amber', 'lock');
  const all = [
    ...Object.entries(NOT_YET),
    ...CONNECTORS.map((name) => [name, NO_CONNECTORS]),
    ...ACCESS.map((name) => [name, NO_ACCESS]),
  ] as [string, string][];
  // The demo could play faster and show the page as another role. A real console has neither.
  const nothing = { speed: () => undefined, role: () => undefined };
  return { ...nothing, ...Object.fromEntries(all.map(([name, text]) => [name, say(text)])) };
}

/** Starting a ticket, signing in and out, and asking the server again. */
export function pageActions(
  wire: Wire,
  goTo: (url: string) => void = (url) => location.assign(url),
): Record<string, Handler> {
  const signOut = async () => {
    try {
      await wire.api.post('/auth/end');
      signedOut(wire, 'You signed out. Your runs keep going.');
    } catch (error) {
      showRefusal(wire, error);
    }
  };
  const start = async (ticketId: string) => {
    const done = `${ticketId} has started.`;
    if (await send(wire, { path: '/api/runs', body: { value: ticketId }, done })) {
      wire.app.DO.sel?.(ticketId);
    }
  };
  return {
    signin: (email) => goTo(`/auth/start${email ? `?as=${encodeURIComponent(email)}` : ''}`),
    signout: () => void signOut(),
    retry: () => void wire.refresh(),
    start: (ticketId) => void start(ticketId),
  };
}

/** What is typed in the bar below goes to the factory only when it has asked a question. */
export async function answer(wire: Wire, text: string): Promise<void> {
  const run = wire.app.cur();
  if (run?.summary.waitingFor !== 'answer') {
    putBack(wire, text);
    wire.app.toast(NOT_ASKED, 'amber', 'bot');
    return;
  }
  const path = `/api/runs/${run.serverId}/answer`;
  const sent = await send(wire, { path, body: { text }, done: `${run.id} has your answer.` });
  if (!sent) putBack(wire, text);
}

/** The page empties the bar before it sends, so words that did not go out are put back. */
export function putBack({ app }: Wire, text: string): void {
  const bar = app.$('cin') as HTMLInputElement;
  if (bar.value) return;
  bar.value = text;
  app.S.draft = text;
}
