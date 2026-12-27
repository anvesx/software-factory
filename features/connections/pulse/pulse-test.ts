/** Tries a person's saved Pulse connection and says in words whether it works. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { ConnectionStore } from '#contracts/ports/accounts/connections.ts';
import { NotConnected } from '#contracts/ports/accounts/connections.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import { PulseRefused } from '#contracts/ports/accounts/pulse-account.ts';

type Deps = { store: ConnectionStore; pulse: PulseAccount };

export function testRoute(d: Deps): ApiRoute {
  return {
    method: 'POST',
    path: '/api/connections/pulse/test',
    needs: 'connect',
    handle: async ({ me }) => {
      try {
        await reachPulse(d, me.id);
        return { ok: true, note: 'ok' };
      } catch (error) {
        return { ok: false, note: reasonFor(error) };
      }
    },
  };
}

async function reachPulse(d: Deps, userId: string): Promise<void> {
  const token = await d.store.pulseToken(userId);
  const { pulse } = await d.store.of(userId);
  if (!pulse) throw new NotConnected('Pulse');
  await d.pulse.people({ url: pulse.url, token }, pulse.projectId);
}

/** Only our own refusals are shown: other errors may carry addresses or tokens. */
function reasonFor(error: unknown): string {
  return error instanceof PulseRefused || error instanceof NotConnected
    ? error.message
    : 'Could not reach Pulse';
}
