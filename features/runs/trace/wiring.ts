/** The trace routes, when the service hands in what they need. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { Usage } from '#contracts/ports/accounts/usage.ts';
import type { RunStore } from '#contracts/ports/work/run-store.ts';
import type { Viewer } from './calls.ts';
import { traceRoutes } from './routes.ts';

export type TraceParts = { usage: Usage; now: () => Date; allows: Viewer['allows'] };
type Deps = Partial<TraceParts> & { store: RunStore; customerId: string };

export function tracesOf({ store, customerId, usage, now, allows }: Deps): ApiRoute[] {
  return usage && now && allows ? traceRoutes({ store, customerId, usage, now, allows }) : [];
}
