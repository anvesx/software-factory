// Sends notes to the real Antigravity SDK in the real sandbox. Only the model is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFile } from '#connectors/builder/antigravity/fake-gemini.ts';
import type { LiveNotes, Note } from '#contracts/ports/work/agent.ts';
import { skip, start } from './antigravity-rig.ts';

/** Offers one note as soon as the model has been asked `after` times. */
function noteAfter(after: number, asked: unknown[]) {
  const read: string[] = [];
  const note: Note = { id: 'n1', text: 'Please say good evening' };
  const live: LiveNotes = {
    waiting: async () => (asked.length >= after && read.length === 0 ? [note] : []),
    wereRead: async (ids) => {
      read.push(...ids);
    },
  };
  return { live, read };
}

for (const after of [1, 3]) {
  test(`a note sent after model request ${after} reaches the model`, { skip }, async (t) => {
    const files = ['one.txt', 'two.txt'];
    const plan = (cwd: string) => files.map((name) => createFile(`${cwd}/${name}`, 'hello'));
    const rig = await start(t, plan, { thinkMs: 1500 });
    const { live, read } = noteAfter(after, rig.asked);
    const answer = await rig.ask(live);
    const heard = rig.asked.filter(({ body }) =>
      JSON.stringify(body).includes('Please say good evening'),
    );
    assert.ok(heard.length > 0, `asked ${rig.asked.length} times, the note was in none`);
    assert.match(JSON.stringify(heard[0]?.body), /person running this work/);
    assert.deepEqual(read, ['n1']);
    assert.equal(typeof answer.text, 'string');
  });
}
