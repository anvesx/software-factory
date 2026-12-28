/** Tests for role panels, people display, and navigation behavior */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { page } from './accounts-rig.ts';

test('an admin who opens a role sees the people and can change them', async () => {
  const { panel, asked } = await page('admin');
  assert.ok(asked.includes('/api/people'));
  assert.match(panel('who', 'viewer')?.body ?? '', /ana@example\.com/);
  assert.equal(
    panel('who', 'builder')?.title,
    "the design's access builder",
    'an agent, not a role',
  );
});

test('anyone else sees the role as before, and the people are never asked for', async () => {
  const { panel, asked } = await page('owner');
  assert.equal(panel('who', 'viewer')?.title, "the design's access viewer");
  assert.ok(!asked.includes('/api/people'));
});

test('back from GitHub, the page opens where the repo is chosen', async () => {
  const { app } = await page('requester', { canAddRepos: true });
  assert.equal(app.S.route, 'connectors');
  assert.deepEqual(app.S.panel, { kind: 'conn', id: 'code' });
});

test('with nothing to choose, the page stays where it is', async () => {
  const { app } = await page('requester');
  assert.equal(app.S.route, 'live');
});
