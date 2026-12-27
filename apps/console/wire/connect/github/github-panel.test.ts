/** What the GitHub panel shows at each step. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connectPanel } from '../panel.ts';
import { connections, GITHUB, REPOS } from '../shared/fixtures.ts';
import type { ConnectState } from '../shared/state.ts';
import { notConnectedYet } from '../shared/state.ts';

const draw = (changes: Partial<ConnectState>) => {
  const { body, foot } = connectPanel('github', { ...notConnectedYet(), ...changes });
  return body + foot;
};
const SIGN_IN = /<a[^>]*href="\/api\/connections\/github\/start"/;

test('without a GitHub App, an admin can create it and nobody else can', () => {
  const view = connections({ gitHubApp: 'none' });
  assert.match(draw({ view, admin: true }), /data-do="capp"/);
  const html = draw({ view, admin: false });
  assert.doesNotMatch(html, /data-do="capp"/);
  assert.match(html, /admin/);
  assert.doesNotMatch(html, SIGN_IN);
});

test('with the app, the person signs in at GitHub', () => {
  assert.match(draw({ view: connections() }), SIGN_IN);
});

test('signed in: usable repos are a choice, the others say what is wrong', () => {
  const html = draw({ view: connections({ pickRepo: true }), repos: REPOS });
  assert.match(html, /<select[^>]*id="github-repo"[\s\S]*<option value="7:42"[^>]*>acme\/shop/);
  assert.doesNotMatch(html, /value="7:43"/);
  assert.match(html, /acme\/old[\s\S]*It is archived\./);
  assert.match(html, /data-do="cgithub"/);
  assert.match(html, /href="https:\/\/github\.com\/apps\/factory\/installations\/new"/);
});

test('no usable repo: only the way to install the app is offered', () => {
  const repos = { ...REPOS, repos: [] };
  const html = draw({ view: connections({ pickRepo: true }), repos });
  assert.doesNotMatch(html, /<select|data-do="cgithub"/);
  assert.match(html, /installations\/new/);
});

test('an install address that is not on GitHub is not a link', () => {
  const repos = { ...REPOS, installUrl: 'javascript:alert(1)' };
  assert.doesNotMatch(draw({ view: connections({ pickRepo: true }), repos }), /javascript:/);
});

test('connected: the repo, test, disconnect, and signing in again to change it', () => {
  const html = draw({ view: connections({ github: GITHUB }) });
  assert.ok(html.includes('acme/shop'));
  assert.match(html, /data-do="ctest:github"/);
  assert.match(html, /data-do="cdis:github"/);
  assert.match(html, SIGN_IN);
});

test('each panel names itself for the page', () => {
  const { title, icon, tag } = connectPanel('github', notConnectedYet());
  assert.deepEqual([title, icon, tag], ['Code host', 'code', 'GitHub']);
  assert.equal(connectPanel('pulse', notConnectedYet()).tag, 'Pulse');
});
