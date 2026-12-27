/** Pulse projects and people routes. */
import type { ApiRoute } from '#contracts/api/http.ts';
import type { PulseAccount } from '#contracts/ports/accounts/pulse-account.ts';
import { readString } from '../read-body.ts';
import { checkPulseUrl } from './check-url.ts';

type Deps = { pulse: PulseAccount; pulseUrls: string[] };

export function listRoutes(d: Deps): ApiRoute[] {
  return [
    {
      method: 'POST',
      path: '/api/connections/pulse/projects',
      needs: 'connect',
      handle: async ({ body }) => ({
        projects: await d.pulse.projects({
          url: checkPulseUrl(readString(body, 'url'), d.pulseUrls),
          token: readString(body, 'token'),
        }),
      }),
    },
    {
      method: 'POST',
      path: '/api/connections/pulse/people',
      needs: 'connect',
      handle: async ({ body }) => ({
        people: await d.pulse.people(
          {
            url: checkPulseUrl(readString(body, 'url'), d.pulseUrls),
            token: readString(body, 'token'),
          },
          readString(body, 'projectId'),
        ),
      }),
    },
  ];
}
