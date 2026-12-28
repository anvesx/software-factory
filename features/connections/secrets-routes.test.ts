import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GitHubRefused } from '#contracts/ports/accounts/github-account.ts';
import { setup } from './test-rig/fixtures.ts';
import { APP, GRANT, link, TOKEN } from './test-rig/test-services.ts';

const MARKERS = [TOKEN, GRANT.token, APP.clientSecret, APP.privateKey, 'ghs-token'];
const body = { url: 'https://pulse.test', token: TOKEN, projectId: 'p1', personId: 'u1' };
const repo = { installationId: 1, repositoryId: 11, branch: 'main' };

async function everyRoute() {
  const all = setup();
  all.saved.app = APP;
  all.saved.grants.set('ann', GRANT);
  all.saved.repos.set('ann', [link(1, 11, 'good')]);
  const start = (await all.call('GET /github/start')) as { url: string };
  const sign = new URL(start.url).searchParams.get('state') ?? '';
  const form = (await all.call('GET /github/app-form')) as { action: string };
  const make = new URL(form.action).searchParams.get('state') ?? '';
  const queries: Record<string, Record<string, string>> = {
    'GET /github/callback': { code: 'c1', state: sign },
    'GET /github/created': { code: 'c2', state: make },
  };
  return { ...all, queries };
}

const shown = (value: unknown) => JSON.stringify(value ?? null);
const clean = (text: string, at: string) => {
  for (const secret of MARKERS) assert.ok(!text.includes(secret), `${at} shows ${secret}`);
};

test('no route shows a secret, whether it works or fails', async () => {
  const { routes, call, broken, queries } = await everyRoute();
  for (const route of routes) {
    const at = `${route.method} ${route.path.slice('/api/connections'.length)}`;
    const input = { body: { ...body, ...repo }, query: queries[at] ?? {} };
    clean(shown(await call(at, input).catch((error) => error.message)), at);
    broken.with = new GitHubRefused('The App is not installed');
    clean(shown(await call(at, input).catch((error) => error.message)), at);
    broken.with = null;
  }
});

test('failures from a bare rig and from bad input show no secret', async () => {
  const { routes, call } = setup();
  for (const route of routes) {
    const at = `${route.method} ${route.path.slice('/api/connections'.length)}`;
    for (const input of [{}, { body: { token: TOKEN, repositoryId: 'x' } }]) {
      clean(shown(await call(at, input).catch((error) => error.message)), at);
    }
  }
});
