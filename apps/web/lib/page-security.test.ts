/** Covers what a page may load, where a form may go, and when the browser is told to keep to https. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { contentPolicy, pageHeaders } from './page-security.ts';

const rule = (policy: string, name: string) =>
  policy.split('; ').find((one) => one.startsWith(`${name} `));

test('only scripts with this answer’s own mark may run', () => {
  const policy = contentPolicy('abc', false);
  assert.equal(rule(policy, 'script-src'), "script-src 'self' 'nonce-abc' 'strict-dynamic'");
  assert.equal(rule(policy, 'default-src'), "default-src 'self'");
});

test('next dev may use eval and its reload socket, a built app may not', () => {
  assert.match(contentPolicy('abc', true), /'unsafe-eval'.*connect-src 'self' ws:/);
  assert.doesNotMatch(contentPolicy('abc', false), /unsafe-eval|ws:/);
});

test('forms go to us or GitHub, and nobody may frame a page', () => {
  const policy = contentPolicy('abc', false);
  assert.equal(rule(policy, 'form-action'), "form-action 'self' https://github.com");
  assert.equal(rule(policy, 'frame-ancestors'), "frame-ancestors 'none'");
  assert.equal(rule(policy, 'base-uri'), "base-uri 'none'");
});

test('the browser is told to keep to https only when it came over https', () => {
  assert.equal(pageHeaders('p', true)['strict-transport-security'], 'max-age=31536000');
  assert.equal(pageHeaders('p', false)['strict-transport-security'], undefined);
});

test('every page passes through the proxy that sends the policy', async () => {
  const proxy = await readFile(new URL('../proxy.ts', import.meta.url), 'utf8');
  assert.match(proxy, /pageHeaders\(/);
  const matcher = new RegExp(`^${/source: '([^']+)'/.exec(proxy)?.[1]}$`);
  for (const page of ['/', '/signin', '/t/123', '/settings/connectors', '/apiary']) {
    assert.match(page, matcher);
  }
  for (const other of ['/api/runs', '/auth/start', '/_next/static/a.js']) {
    assert.doesNotMatch(other, matcher);
  }
});
