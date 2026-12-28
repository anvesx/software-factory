import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppForm, ConnectionsView } from '#contracts/api/connections.ts';
import type { Redirect } from '#contracts/api/http.ts';
import { BadRequest } from '#contracts/api/http.ts';
import { setup } from '../test-rig/fixtures.ts';
import { APP } from '../test-rig/test-services.ts';

const ORIGIN = 'http://factory.test';

test('only an admin creates the App, and every other route needs connect', () => {
  const { routes } = setup();
  const needs = (action: string) =>
    routes
      .filter((route) => route.needs === action)
      .map((route) => `${route.method} ${route.path.slice('/api/connections'.length)}`)
      .sort();
  assert.deepEqual(needs('manage-users'), ['GET /github/app-form', 'GET /github/created']);
  assert.deepEqual(needs('connect'), [
    'GET ',
    'GET /github/callback',
    'GET /github/repos',
    'GET /github/start',
    'POST /github',
    'POST /github/branch',
    'POST /github/drop',
    'POST /github/remove',
    'POST /github/test',
    'POST /pulse',
    'POST /pulse/drop',
    'POST /pulse/people',
    'POST /pulse/projects',
    'POST /pulse/test',
  ]);
  assert.equal(routes.length, 16);
});

test('the form asks GitHub for exactly the rights the factory uses', async () => {
  const form = (await setup().call('GET /github/app-form')) as AppForm;
  assert.match(form.action, /^https:\/\/github\.com\/settings\/apps\/new\?state=[^&]+$/);
  const { name, ...manifest } = JSON.parse(form.manifest);
  assert.match(name, /^.{1,34}$/);
  assert.deepEqual(manifest, {
    url: ORIGIN,
    redirect_url: `${ORIGIN}/api/connections/github/created`,
    callback_urls: [`${ORIGIN}/api/connections/github/callback`],
    setup_url: `${ORIGIN}/settings/connectors/github`,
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
});

test('an App for an organization is created there', async () => {
  const form = (await setup('my org').call('GET /github/app-form')) as AppForm;
  assert.match(
    form.action,
    /^https:\/\/github\.com\/organizations\/my%20org\/settings\/apps\/new\?state=/,
  );
});

test('coming back from GitHub saves the App once and returns to the console', async () => {
  const { call, calls, saved } = setup();
  assert.equal(((await call('GET ')) as ConnectionsView).gitHubApp, 'none');
  const form = (await call('GET /github/app-form')) as AppForm;
  const state = new URL(form.action).searchParams.get('state') ?? '';
  await assert.rejects(call('GET /github/created', { query: { state } }), BadRequest);
  const back = await call('GET /github/created', { query: { code: 'c9', state } });
  assert.equal((back as Redirect).url, '/settings/connectors/github');
  assert.deepEqual(calls, [['createApp', 'c9']]);
  assert.deepEqual(saved.app, APP);
  assert.equal(((await call('GET ')) as ConnectionsView).gitHubApp, 'ready');
});
