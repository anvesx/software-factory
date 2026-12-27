import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { signInPicker } from './sign-in.ts';

const design = await readFile(new URL('../../design/scripts/signin.js', import.meta.url), 'utf8');

test("the design's Google button stays when there are no test people", () => {
  const page = signInPicker(design, { signInAs: [], waiting: null });
  assert.match(page, /class="btn pri sg-go" data-do="signin"/);
  assert.match(page, /An admin decides what you may do here/);
  assert.doesNotMatch(
    page,
    /acme\.example accounts only|lasts 8 hours|Your Google Workspace account/,
  );
});

test('a person without a role is told who can give one', () => {
  const page = signInPicker(design, { signInAs: [], waiting: 'ana@x.test' });
  assert.match(page, /ana@x\.test is signed in\. An admin must give you a role\./);
});

test('an address cannot put its own markup or replacement signs on the page', () => {
  const page = signInPicker(design, { signInAs: [], waiting: "<b>$'@x.test" });
  assert.match(page, /&lt;b&gt;\$(&#39;|')@x\.test is signed in/);
});
