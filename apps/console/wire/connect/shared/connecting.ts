/** What every button of the connection panels shares: the page, reading again, and one at a time. */
import type { ConnectionsView, ReposView } from '#contracts/api/connections.ts';
import { showRefusal } from '../../accounts/refusal.ts';
import type { Wire } from '../../page.ts';
import type { ConnectState } from './state.ts';

export type Connecting = {
  wire: Wire;
  state: ConnectState;
  redraw: () => void;
};

/** Reads when a panel opens. A button pressed meanwhile knows better, so this reading then stops. */
export async function readUnlessPressed(page: Connecting): Promise<void> {
  const before = page.state.changes;
  const isOld = () => page.state.changes !== before;
  try {
    await readConnections(page, isOld);
  } catch (error) {
    if (!isOld()) showRefusal(page.wire, error);
  }
}

/** Reads the connections, and the repos of someone who just signed in at GitHub. */
export async function readConnections(page: Connecting, isOld = () => false): Promise<void> {
  const { wire, state, redraw } = page;
  const view = await wire.api.get<ConnectionsView>('/api/connections');
  // An old answer must not replace work started after this read.
  if (isOld()) return;
  const repos = view.canAddRepos
    ? await wire.api.get<ReposView>('/api/connections/github/repos')
    : null;
  if (isOld()) return;
  Object.assign(state, { view, repos });
  redraw();
}

/**
 * Reads the whole page again after a change, this panel last. Clicks are ignored while the page is
 * busy, so a panel drawn before the rest would look ready and lose the person's next click.
 */
export async function readAfterChange(page: Connecting): Promise<void> {
  await page.wire.refresh();
  await readConnections(page);
}

/** Runs the work of one button. A second click waits, and a refusal is shown. */
export async function oneAtATime(page: Connecting, work: () => Promise<void>): Promise<void> {
  const { wire, state } = page;
  if (wire.busy) return;
  wire.busy = true;
  state.changes += 1;
  try {
    await work();
  } catch (error) {
    showRefusal(wire, error);
  } finally {
    wire.busy = false;
    state.changes += 1;
  }
}

/** What someone typed or picked in a box of the panel. */
export const boxValue = (wire: Wire, id: string): string =>
  (wire.app.$(id) as HTMLInputElement | null)?.value.trim() ?? '';
