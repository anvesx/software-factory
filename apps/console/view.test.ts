import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esc } from './view.ts';

test('text from outside cannot become a tag or leave an attribute', () => {
  assert.equal(esc(`<b a="1" c='2'>&`), '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;');
});
