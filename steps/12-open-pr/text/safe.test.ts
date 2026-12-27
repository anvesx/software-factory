/** Text from tickets, people and models is shown as text and can do nothing else. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cell, safe } from './safe.ts';

const GAP = '\u200b';

test('plain words and inline code stay as they are, on one line', () => {
  assert.equal(safe('  Use `a_b(<T>)`\n\n now. '), 'Use `a_b(<T>)` now.');
});

test('markup outside code is shown, not used', () => {
  assert.equal(
    safe('<img src=x> *a* _b_ [c](d) ~~e~~'),
    '\\<img src=x\\> \\*a\\* \\_b\\_ \\[c\\](d) \\~\\~e\\~\\~',
  );
  assert.equal(safe('one ` tick and \\'), 'one \\` tick and \\\\');
  assert.equal(safe('&lt;b&gt;'), '\\&lt;b\\&gt;');
});

test('nobody is mentioned, no issue is linked and no address becomes a link', () => {
  assert.equal(safe('@ana'), `@${GAP}ana`);
  assert.equal(safe('Closes #12'), `Closes \\#${GAP}12`);
  assert.equal(safe('Closes GH-12'), `Closes GH-${GAP}12`);
  assert.equal(safe('https://x.test'), `https:${GAP}//x.test`);
  assert.equal(safe('www.x.test'), `www${GAP}.x.test`);
});

test('an email address is removed, in code too', () => {
  assert.equal(
    safe('ask a.b+c@x-y.co.in or `d@e.com`'),
    'ask (email removed) or `(email removed)`',
  );
});

test('a table cell keeps its bars', () => {
  assert.equal(cell('a|b `c|d`'), 'a\\|b `c\\|d`');
});
