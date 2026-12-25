/** What is kept of each tool's output. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ask, footer, noise, printing } from './fixtures.ts';

test('colour codes and Kiro noise are gone and the JSON survives', async () => {
  const json = '{"quote":"> a","list":[1]}';
  const banner =
    '\u001b[32mAll tools are now trusted (!).\u001b[0m\nLearn more at https://kiro.dev\n\n';
  const output = `${noise}${banner}\u001b[38;5;141m> \u001b[0m${json}${footer}`;
  assert.equal((await ask(printing(output))).text, json);
  assert.equal((await ask(printing(`${noise}${json}${footer}`))).text, json);
});

test('a quoted line inside an answer does not cut what is above it', async () => {
  const text = 'He wrote:\n> no';
  assert.equal((await ask(printing(`${text}${footer}`))).text, text);
});

test('only the last Codex message is kept, whichever stream comes first', async () => {
  const log =
    'OpenAI Codex\n--------\nuser\nsay it\nhook: UserPromptSubmit\ncodex\nlooking\n' +
    'exec\nls\ncodex\nalpha\nbeta\nhook: Stop\nhook: Stop Completed\ntokens used\n2,460\n';
  for (const output of [`alpha\nbeta\n${log}`, `${log}alpha\nbeta\n`]) {
    assert.equal((await ask(printing(output), { worker: 'codex' })).text, 'alpha\nbeta');
  }
});
