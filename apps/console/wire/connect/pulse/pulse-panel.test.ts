/** What the Pulse panel shows at each step. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { connectPanel } from '../panel.ts';
import { connections, URL_ONE } from '../shared/fixtures.ts';
import type { ConnectState, PulseForm } from '../shared/state.ts';
import { notConnectedYet } from '../shared/state.ts';

const draw = (changes: Partial<ConnectState>) => {
  const { body, foot } = connectPanel('pulse', { ...notConnectedYet(), ...changes });
  return body + foot;
};
const form = (changes: Partial<PulseForm> = {}): PulseForm => ({
  ...{ url: URL_ONE, token: 'secret-token', projects: null, projectId: '', people: null },
  ...changes,
});
const EVIL = '<img src=x onerror="go()">';

test('before the server answers, it says it is reading', () => {
  assert.match(draw({}), /Reading/);
});

test('not connected: one button opens the form', () => {
  const html = draw({ view: connections() });
  assert.match(html, /data-do="cform"/);
  assert.doesNotMatch(html, /cdis|ctest/);
});

test('the token box hides what is typed and never holds the token', () => {
  const html = draw({ view: connections(), form: form() });
  assert.match(html, /<input[^>]*id="pulse-token"[^>]*type="password"[^>]*autocomplete="off"/);
  assert.match(html, /data-do="cprojects"/);
  assert.match(html, /data-do="ccancel"/);
});

test('one address is shown, several are a choice', () => {
  const one = draw({ view: connections(), form: form() });
  assert.ok(one.includes(URL_ONE) && !one.includes('id="pulse-url"'));
  const urls = [URL_ONE, 'https://uat.example.com'];
  const many = draw({ view: connections({ pulseUrls: urls }), form: form() });
  assert.match(many, /<select[^>]*id="pulse-url"/);
  assert.match(many, /<option value="https:\/\/uat\.example\.com"/);
});

test('after the token come the projects, after the project the people', () => {
  const projects = [{ id: 'p"1', name: EVIL }];
  const second = draw({ view: connections(), form: form({ projects }) });
  assert.match(second, /<select[^>]*id="pulse-project"/);
  assert.match(second, /<option value="p&quot;1"/);
  assert.match(second, /data-do="cpeople"/);
  assert.doesNotMatch(second, /id="pulse-token"/);
  const people = [{ id: 'u1', name: 'Ana Rao' }];
  const third = draw({ view: connections(), form: form({ projects, projectId: 'p"1', people }) });
  assert.match(third, /<select[^>]*id="pulse-person"[\s\S]*Ana Rao/);
  assert.match(third, /data-do="cpulse"/);
  for (const html of [second, third]) assert.doesNotMatch(html, /<img|secret-token/);
});

test('a project without people says so instead of an empty choice', () => {
  const html = draw({ view: connections(), form: form({ projects: [], people: [] }) });
  assert.doesNotMatch(html, /<select[^>]*id="pulse-person"/);
});
