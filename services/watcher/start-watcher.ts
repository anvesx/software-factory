/** Looks at every board again and again, one look at a time, until it is stopped. */
import { setTimeout as sleep } from 'node:timers/promises';
import type { WatcherDeps } from './watcher.ts';
import { watchOnce } from './watcher.ts';

/** Returns the function that stops it: a look in progress finishes, a wait is cut short. */
export function startWatcher(deps: WatcherDeps, { everyMs }: { everyMs: number }) {
  const stopping = new AbortController();
  const finished = watchUntil(stopping.signal, deps, everyMs);
  return async (): Promise<void> => {
    stopping.abort();
    await finished;
  };
}

async function watchUntil(stop: AbortSignal, deps: WatcherDeps, everyMs: number): Promise<void> {
  while (!stop.aborted) {
    await watchOnce(deps).catch((error: Error) => deps.log(error.message));
    await sleep(everyMs, undefined, { signal: stop }).catch(() => undefined);
  }
}
