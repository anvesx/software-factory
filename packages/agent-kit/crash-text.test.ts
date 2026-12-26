/** What a run's note says when a worker program crashes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crashText } from './crash-text.ts';

test('the error comes first, and the end of the output follows', () => {
  const stack = '    at load (node:internal/loader:857:12)\n'.repeat(30);
  const text = crashText(
    `Starting\nTypeError [ERR_X]: Unknown file extension ".py"\n${stack}Node v26`,
  );
  const [first = '', ...rest] = text.split('\n');
  assert.equal(first, 'TypeError [ERR_X]: Unknown file extension ".py"');
  assert.ok(rest.join('\n').endsWith('Node v26'));
});

test('of several errors the last one is named, because Python prints the cause first', () => {
  const text = crashText('KeyError: a\nTraceback\nmodule.errors.ApiError: 429 too many requests\n');
  assert.equal(text.split('\n')[0], 'module.errors.ApiError: 429 too many requests');
});

test('without an error line it is the end of the output', () => {
  assert.equal(crashText(`HEAD${'x'.repeat(496)}TAIL`), `${'x'.repeat(496)}TAIL`);
  assert.equal(crashText('boom'), 'boom');
  assert.equal(crashText(''), '');
});

test('a very long error line is cut', () => {
  const [first = ''] = crashText(`Error: ${'y'.repeat(9000)}\nend`).split('\n');
  assert.equal(first.length, 500);
});
