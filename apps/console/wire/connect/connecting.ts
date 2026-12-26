/** What every button of the connection panels shares: the page, reading again, and one at a time. */
import type { ConnectionsView, ReposView } from '#contracts/api/connections.ts';
import type { Wire } from '../page.ts';
import { showRefusal } from '../refusal.ts';
import type { ConnectState } from './state.ts';

export type Connecting = {
  wire: Wire;
  state: ConnectState;
  redraw: () => void;
};

/** Reads the connections, and the repos of someone who just signed in at GitHub. */
export async function readConnections({ wire, state, redraw }: Connecting): Promise<void> {
  const view = await wire.api.get<ConnectionsView>('/api/connections');
  const repos = view.pickRepo
    ? await wire.api.get<ReposView>('/api/connections/github/repos')
    : null;
  Object.assign(state, { view, repos });
  redraw();
}

/** Runs the work of one button. A second click waits, and a refusal is shown. */
export async function oneAtATime(wire: Wire, work: () => Promise<void>): Promise<void> {
  if (wire.busy) return;
  wire.busy = true;
  try {
    await work();
  } catch (error) {
    showRefusal(wire, error);
  } finally {
    wire.busy = false;
  }
}

/** What someone typed or picked in a box of the panel. */
export const boxValue = (wire: Wire, id: string): string =>
  (wire.app.$(id) as HTMLInputElement | null)?.value.trim() ?? '';
