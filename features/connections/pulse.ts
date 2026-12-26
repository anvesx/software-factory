/** All Pulse routes, joined from the files that each do one part. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { Assignments } from '#contracts/ports/assignments.ts';
import type { ConnectionStore } from '#contracts/ports/connections.ts';
import type { PulseAccount } from '#contracts/ports/pulse-account.ts';
import { listRoutes } from './pulse-list.ts';
import { testRoute } from './pulse-test.ts';
import { writeRoutes } from './pulse-write.ts';

type PulseDeps = {
  store: ConnectionStore;
  pulse: PulseAccount;
  assignments: Assignments;
  pulseUrls: string[];
  firstLook(userId: string): Promise<void>;
  hasLiveRuns(userId: string): Promise<boolean>;
};

export function pulseRoutes(d: PulseDeps): ApiRoute[] {
  return [...listRoutes(d), ...writeRoutes(d), testRoute(d)];
}
