/** Keeps an open Tracker or Code host panel true while the person looks at it. */
import type { ConnectionsView } from '#contracts/api/connections.ts';
import type { Connecting } from './connecting.ts';
import type { ConnectState, Service } from './state.ts';

/** Reads the connections again and draws only a changed answer. */
export function lookAgain({ wire, state, redraw }: Connecting, openPanel: () => Service | null) {
  // Drawing again would wipe what the person is typing or choosing.
  const inUse = () => {
    const service = openPanel();
    return service === null || wire.busy || state.asking !== null || hasBoxes(state, service);
  };
  return async (): Promise<void> => {
    if (inUse()) return;
    // The page's own refresh already says when the server cannot be reached.
    const view = await wire.api.get<ConnectionsView>('/api/connections').catch(() => null);
    if (!view || inUse() || JSON.stringify(view) === JSON.stringify(state.view)) return;
    state.view = view;
    redraw();
  };
}

/** Whether the open panel shows something to fill in. The other panel's boxes do not count. */
function hasBoxes(state: ConnectState, service: Service): boolean {
  if (service === 'pulse') return state.form !== null;
  return state.repos !== null || (state.view?.repos.length ?? 0) > 0;
}
