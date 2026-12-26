// Asks again for the runs and the open run while the page can be seen.
import type { Store } from './state.ts';

export function poll(
  store: Store,
  every: (ms: number, run: () => void) => void,
  hidden: () => boolean,
) {
  let busy = false;
  every(2000, () => {
    if (hidden() || busy) return;
    busy = true;
    // A first load that failed, with the server down, is tried again.
    const work = store.isLoaded() ? store.refresh() : store.load();
    void work.finally(() => {
      busy = false;
    });
  });
}
