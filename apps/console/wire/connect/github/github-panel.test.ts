/** What the multi-repository GitHub panel shows at each step. */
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
const SECOND = { ...GITHUB, installationId: 8, repositoryId: 88, owner: 'other', repo: 'api' };

test('without a GitHub App, only an admin can create it', () => {
  const view = connections({ gitHubApp: 'none' });
  assert.match(draw({ view, admin: true }), /data-do="capp"/);
  assert.doesNotMatch(draw({ view, admin: false }), SIGN_IN);
});

test('without repos, the person signs in at GitHub', () => {
  assert.match(draw({ view: connections() }), SIGN_IN);
});

test('two repos have labelled branches and distinguishable actions', () => {
  const html = draw({ view: connections({ repos: [GITHUB, SECOND] }) });
  assert.match(html, /acme\/shop[\s\S]*for="github-branch-42"[\s\S]*value="main"/);
  assert.match(html, /other\/api[\s\S]*data-do="cremove:88" aria-label="Remove other\/api"/);
  assert.match(html, /data-do="ctestrepo:42" aria-label="Test acme\/shop"/);
  assert.equal(html.match(/Work starts from the parent branch/g)?.length, 1);
});

test('a test result is drawn only below the repo that was tested', () => {
  const tested = { pulse: null, github: { repositoryId: 88, ok: false, note: 'No access.' } };
  const html = draw({ view: connections({ repos: [GITHUB, SECOND] }), tested });
  assert.ok(html.indexOf('No access.') > html.indexOf('other/api'));
  assert.ok(html.indexOf('No access.') > html.indexOf('acme/shop'));
});

test('the picker excludes connected repos and disables a problem with its reason', () => {
  const html = draw({ view: connections({ repos: [GITHUB], canAddRepos: true }), repos: REPOS });
  assert.doesNotMatch(html, /value="7:42"/);
  assert.match(html, /<option[^>]*disabled>acme\/old.*main.*It is archived\./);
  assert.match(html, /Install the App in another organisation/);
});

test('all offered repos connected says so and keeps the install link', () => {
  const offered = { ...REPOS, repos: [{ ...GITHUB, problem: null }] };
  const html = draw({ view: connections({ repos: [GITHUB], canAddRepos: true }), repos: offered });
  assert.match(html, /All offered repositories are already connected\./);
  assert.match(html, /Install the App in another organisation/);
});

test('connected repos without a valid sign-in offer sign-in to add another', () => {
  assert.match(
    draw({ view: connections({ repos: [GITHUB] }) }),
    /Sign in at GitHub to add a repository/,
  );
});

test('server values are escaped and unsafe install addresses are not links', () => {
  const evil = { ...GITHUB, repo: '<img onerror=alert(1)>', parentBranch: '<main>' };
  assert.doesNotMatch(draw({ view: connections({ repos: [evil] }) }), /<img|value="<main>"/);
  const repos = { ...REPOS, installUrl: 'javascript:alert(1)' };
  assert.doesNotMatch(draw({ view: connections({ canAddRepos: true }), repos }), /javascript:/);
});
