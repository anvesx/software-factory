/** The reading agent for real: its own locked process, the real door, a stand-in for Google. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AgentFailed } from '#contracts/ports/work/agent.ts';
import { call, say, start } from './adk-rig.ts';

test('the answer comes back, and only the door knows the real token', async (t) => {
  const { ask, asked } = await start(t, () => say('hello'));
  const answer = await ask('gemini-pro');
  assert.equal(answer.text, 'hello');
  assert.equal(answer.worker, 'gemini-pro');
  assert.equal(asked.length, 1);
  assert.match(
    asked[0]?.url ?? '',
    /^\/v1\/projects\/test-project\/.*\/models\/gemini-3\.1-pro-preview:/,
  );
  assert.equal(asked[0]?.headers.authorization, 'Bearer real-token');
  assert.doesNotMatch(JSON.stringify(asked), /dummy-key/);
  assert.match(asked[0]?.body ?? '', /What is the answer\?/);
});

test('the model reads a real file and sees its text on the next call', async (t) => {
  const { ask, asked } = await start(t, (results) =>
    results === 0 ? call('read_file', { path: 'note.txt' }) : say('42'),
  );
  assert.equal((await ask()).text, '42');
  assert.equal(asked.length, 2);
  assert.match(asked[1]?.body ?? '', /the answer is 42/);
});

test('no tool call reaches a file outside the folder', async (t) => {
  const tries = ['../secret.txt', '/etc/hosts', 'link.txt'];
  const { ask, asked } = await start(t, (results) => {
    const next = tries[results];
    return next ? call('read_file', { path: next }) : say('refused');
  });
  assert.equal((await ask()).text, 'refused');
  const last = asked[3]?.body ?? '';
  assert.equal(last.match(/outside the folder/g)?.length, 3);
  assert.doesNotMatch(last, /TOP-SECRET|localhost/);
});

test('a model that never stops asking for tools is stopped after 40 calls', async (t) => {
  const { ask, asked } = await start(t, () => call('list_files', { path: '.' }));
  await assert.rejects(ask(), AgentFailed);
  assert.equal(asked.length, 40);
});

test('an answer in several parts comes back whole, without the model thinking aloud', async (t) => {
  const parts = [{ text: 'let me think', thought: true }, { text: 'forty' }, { text: '-two' }];
  const { ask } = await start(t, () => parts);
  assert.equal((await ask()).text, 'forty-two');
});

test('a tool that fails tells the model why, and the model can go on', async (t) => {
  for (const [name, args] of [
    ['list_files', { path: 'missing' }],
    ['search_text', { term: 'x', path: '../' }],
  ] as const) {
    const { ask, asked } = await start(t, (seen) => (seen ? say('went on') : call(name, args)));
    assert.equal((await ask()).text, 'went on');
    assert.match(asked[1]?.body ?? '', /"error":"[^"]*(missing|outside)/);
  }
});

test('words said before using a tool are not part of the answer', async (t) => {
  const { ask } = await start(t, (seen) =>
    seen
      ? say('{"found":42}')
      : [...say('I will look first.'), ...call('read_file', { path: 'note.txt' })],
  );
  assert.equal((await ask()).text, '{"found":42}');
});
