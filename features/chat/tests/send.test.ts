/** Sending a chat message: it is kept only when its action worked, and acts once however often it is sent. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { BadRequest } from '#contracts/api/http.ts';
import type { ChatMessage } from '#contracts/api/workspace/chat.ts';
import type { MessageDraft } from '#contracts/ports/work/message-store.ts';
import { sampleRun } from '#packages/test-kit/samples.ts';
import type { SendDeps } from '../send.ts';
import { send } from '../send.ts';

const ME = { id: 'me', email: 'me@x.test', name: 'Me', role: 'owner' } as const;
const QUESTION = { clientId: '3f0c1c9e-1', text: 'Why?', mode: 'question', planHash: 'seen' };

test('a message whose action fails is not kept, and the same message can be sent again', async () => {
  const { ask, kept, asked, plan } = world();
  plan.hash = 'newer';

  await assert.rejects(ask(QUESTION), /The plan changed/);
  await assert.rejects(ask(QUESTION), /The plan changed/);
  assert.deepEqual(kept, []);

  plan.hash = 'seen';
  assert.equal((await ask(QUESTION)).text, 'Why?');
  assert.deepEqual([kept.length, asked], [1, ['Why?']]);
});

test('a repeat gives the kept message and does not act again, even when the run has moved on', async () => {
  const { ask, asked, run } = world();
  const first = await ask(QUESTION);
  run.waitingFor = null;

  assert.deepEqual(await ask(QUESTION), first);
  assert.deepEqual(asked, ['Why?']);
});

test('eight copies sent at once act once and all get the same message', async () => {
  const { ask, asked } = world();
  const answers = await Promise.all(Array.from({ length: 8 }, () => ask(QUESTION)));

  assert.deepEqual([new Set(answers.map((one) => one.id)).size, asked.length], [1, 1]);
});

function world() {
  const run = sampleRun({ waitingFor: 'plan-approval' });
  const plan = { hash: 'seen' };
  const kept: MessageDraft[] = [];
  const asked: string[] = [];
  let ids = 0;
  const deps = {
    ...{ customerId: 'c', newId: () => `m${++ids}`, now: () => new Date(0) },
    ...{ allows: () => true, rejectsSecret: () => false },
    folders: { thread: async (_: unknown, id: string) => ({ id, runId: run.id }) },
    store: { get: async () => run },
    messages: memoryMessages(kept),
    async question(_: string, hash: string, text: string) {
      if (hash !== plan.hash) throw new BadRequest('The plan changed, look again.');
      asked.push(text);
    },
  } as unknown as SendDeps;
  const ask = (body: object) => send(deps, ME, 't', body);
  return { ask, kept, asked, plan, run };
}

function memoryMessages(kept: MessageDraft[]) {
  const same = (id: string) => kept.find((one) => one.clientId === id) as ChatMessage | undefined;
  return {
    find: async (_c: string, _t: string, clientId: string) => same(clientId) ?? null,
    countSince: async () => kept.length,
    async add(draft: MessageDraft) {
      if (!same(draft.clientId)) kept.push(draft);
      return same(draft.clientId);
    },
  };
}
