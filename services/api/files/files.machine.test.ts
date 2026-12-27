import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../test-rig/test-server.ts';

test('the console files are served, and TypeScript arrives as JavaScript', async (t) => {
  const { send } = await start(t);
  const page = await send('GET', '/');
  assert.equal(page.text, '<h1>console</h1>');
  assert.match(String(page.headers['content-type']), /^text\/html/);
  const script = await send('GET', '/view.ts');
  assert.match(String(script.headers['content-type']), /^text\/javascript/);
  assert.doesNotMatch(script.text, /number/);
  assert.match(script.text, /export const n\s+= 1;/);
});

test('nothing outside the console folder and no test file is served', async (t) => {
  const { send } = await start(t);
  const paths = [
    '/../package.json',
    '/%2e%2e/package.json',
    '/..%2fpackage.json',
    '/link.json',
    '/view.test.ts',
    '/VIEW.TEST.TS',
    '/missing.js',
    '/index.html/x',
    '/%00',
    '/%zz',
    '/api/nothing',
  ];
  for (const url of paths) assert.equal((await send('GET', url)).status, 404, url);
});

test('every answer carries the security headers', async (t) => {
  const { send, post } = await start(t);
  const replies = [await send('GET', '/'), await send('GET', '/nope'), await post('/api/x')];
  for (const { headers } of replies) {
    assert.equal(
      headers['content-security-policy'],
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self' https://github.com",
    );
    assert.equal(headers['x-content-type-options'], 'nosniff');
  }
});

test('sends the two libraries of the plan page and no other package', async (t) => {
  const { send } = await start(t);
  for (const url of ['/lib/marked.js', '/lib/purify.js']) {
    const reply = await send('GET', url);
    assert.equal(reply.status, 200, url);
    assert.equal(reply.headers['content-type'], 'text/javascript; charset=utf-8');
    assert.match(reply.text, /export\s*\{/);
  }
  for (const url of [
    '/lib/pg.js',
    '/lib/../node_modules/pg/package.json',
    '/node_modules/marked',
  ]) {
    assert.equal((await send('GET', url)).status, 404, url);
  }
});
