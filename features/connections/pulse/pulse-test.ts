/** Pulse test route. */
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
      let ok = true;
      let note = 'ok';
      try {
        const token = await d.store.pulseToken(me.id);
        const c = await d.store.of(me.id);
        if (!c.pulse) throw new NotConnected('Pulse');
        await d.pulse.people({ url: c.pulse.url, token }, c.pulse.projectId);
      } catch (e) {
        ok = false;
        note =
          e instanceof PulseRefused || e instanceof NotConnected
            ? e.message
            : 'Could not reach Pulse';
      }
      return { ok, note };
    },
  };
}
