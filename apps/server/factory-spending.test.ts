/** The factory stop is fail-closed before a model reservation can be written. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FactoryStopped } from '#contracts/ports/guards/factory-switch.ts';
import { factorySpending } from './factory-spending.ts';

test('stopped or unreadable switches refuse reservations without calling spending', async () => {
  let reserved = 0;
  const spending = { reserve: async () => String(++reserved), settle: async () => undefined };
  const call = { model: 'gemini', micros: 1, callId: null };
  const stopped = factorySpending(
    {
      read: async () => ({ stopped: true, by: 'a', at: 'now', note: '' }),
      set: async () => {
        throw new Error('unused');
      },
    },
    spending,
  );
  await assert.rejects(stopped.reserve(call), FactoryStopped);
  const broken = factorySpending(
    {
      read: async () => Promise.reject(new Error('down')),
      set: async () => {
        throw new Error('unused');
      },
    },
    spending,
  );
  await assert.rejects(broken.reserve(call), FactoryStopped);
  assert.equal(reserved, 0);
});
