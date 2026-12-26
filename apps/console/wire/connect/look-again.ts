/** Keeps an open Tracker or Code host panel true while the person looks at it. */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Connecting } from './connecting.ts';

/** Reads the connections again and draws only a changed answer. */
export function lookAgain({ wire, state, redraw }: Connecting, isOpen: () => boolean) {
  // Drawing again would wipe what the person is typing or choosing.
  const inUse = () =>
    wire.busy || state.form !== null || state.asking !== null || state.repos !== null;
  return async (): Promise<void> => {
    if (!isOpen() || inUse()) return;
    // The page's own refresh already says when the server cannot be reached.
    const view = await wire.api.get<ConnectionsView>('/api/connections').catch(() => null);
    if (!view || inUse() || JSON.stringify(view) === JSON.stringify(state.view)) return;
    state.view = view;
    redraw();
  };
}
