/** What GitHub is asked to create: the App's addresses and permissions, and where to send them. */

/** Where a person lands after GitHub. Fixed here, never read from a query. */
export const GITHUB_PAGE = '/settings/connectors/github';

export function newAppPage(organization: string | null): string {
  if (!organization) return 'https://github.com/settings/apps/new';
  return `https://github.com/organizations/${encodeURIComponent(organization)}/settings/apps/new`;
}

export function appManifest(origin: string, today: Date): string {
  return JSON.stringify({
    name: `Factory ${today.toISOString().slice(0, 10)}`,
    url: origin,
    redirect_url: `${origin}/api/connections/github/created`,
    callback_urls: [`${origin}/api/connections/github/callback`],
    setup_url: `${origin}${GITHUB_PAGE}`,
    public: false,
    default_permissions: {
      contents: 'write',
      workflows: 'write',
      pull_requests: 'write',
      checks: 'read',
      statuses: 'read',
      metadata: 'read',
    },
    default_events: [],
  });
}
