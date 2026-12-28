/** The web app has no rules of its own: /api and /auth are the backend's. proxy.ts sends the CSP. */
import type { NextConfig } from 'next';

const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:4312';

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  rewrites: async () =>
    ['/api/:path*', '/auth/:path*'].map((source) => ({
      source,
      destination: `${BACKEND}${source}`,
    })),
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'x-content-type-options', value: 'nosniff' },
        { key: 'x-frame-options', value: 'DENY' },
        { key: 'referrer-policy', value: 'same-origin' },
      ],
    },
  ],
};

export default config;
