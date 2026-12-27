// Shows how notes travel to a working agent through two files in its state folder.
import assert from 'node:assert/strict';
import { appendFile, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { agentThat, box } from './notes-rig.ts';

const linesOf = (file: string) =>
  readFile(file, 'utf8').then(
    (text) => text.trim().split('\n'),
    () => [],
  );

test('a waiting note is sent once, and counts as read when the worker says so', async () => {
  const mail = box({ id: 'n1', text: 'Two\nlines' });
  let sent: string[] = [];
  let early: string[] = [];
  await agentThat(async (notes, read) => {
    while (mail.looks() < 5) await sleep(1);
    sent = await linesOf(notes);
    early = [...mail.read];
    await appendFile(read, 'n1\n');
    while (mail.read.length === 0) await sleep(1);
  })(mail.live);
  assert.deepEqual(
    sent.map((line) => JSON.parse(line)),
    [{ id: 'n1', text: 'Two\nlines' }],
  );
  assert.deepEqual([early, mail.read], [[], ['n1']]);
});

test('a note read just before the end is still marked, and only once', async () => {
  const mail = box({ id: 'n1', text: 'a' }, { id: 'n2', text: 'b' });
  await agentThat(async (notes, read) => {
    while ((await linesOf(notes)).length < 2) await sleep(1);
    await appendFile(read, 'n1\n');
  })(mail.live);
  assert.deepEqual(mail.read, ['n1']);
});

test('the connector stops looking for notes when the work is over', async () => {
  const mail = box();
  await agentThat(async () => {
    while (mail.looks() < 2) await sleep(1);
  })(mail.live);
  const looks = mail.looks();
  await sleep(20);
  assert.equal(mail.looks(), looks);
});

test('a look that fails once does not lose the work or the note', async () => {
  const mail = box({ id: 'n1', text: 'a' });
  let failed = false;
  const waiting = async () => {
    if (failed) return mail.live.waiting();
    failed = true;
    throw new Error('The database blinked');
  };
  await agentThat(async (notes) => {
    while ((await linesOf(notes)).length < 1) await sleep(1);
  })({ ...mail.live, waiting });
  assert.ok(failed);
});
