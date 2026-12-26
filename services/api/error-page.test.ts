/** A refused sign-in says why and offers a way back. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorPage } from './error-page.ts';

test('the page says why and links back to the factory', () => {
  const page = errorPage('An admin switched this account off.');
  assert.match(page, /<p>An admin switched this account off\.<\/p>/);
  assert.match(page, /<a href="\/">Back to the factory<\/a>/);
});

test('words from outside cannot become markup', () => {
  const page = errorPage('<img src="x" onerror="go()"> & more');
  assert.match(page, /<p>&lt;img src=&quot;x&quot; onerror=&quot;go\(\)&quot;&gt; &amp; more<\/p>/);
});
