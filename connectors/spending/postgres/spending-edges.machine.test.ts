/** The edges of the spending record: exact limits, large sums, other time zones, two connections. */
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import {
  call,
  clock,
  cost,
  database,
  resetClockAndData,
  setUp,
  spending,
  tearDown,
} from './spending-rig.ts';

const limitReached = { name: 'DailyLimitReached' };

before(setUp);
beforeEach(resetClockAndData);
after(tearDown);

test('a call may use exactly what is left, and one never settled keeps its share', async () => {
  const record = spending(1_000_000);
  await record.reserve(call(700_000));
  await record.reserve(call(300_000));
  await assert.rejects(record.reserve(call(1)), limitReached);
});

test('sums too large for a 32-bit number still add up', async () => {
  const record = spending(3_000_000_000);
  await record.settle(await record.reserve(call(2_500_000_000)), cost(2_500_000_000));
  await record.reserve(call(400_000_000));
  await assert.rejects(record.reserve(call(600_000_000)), limitReached);
});

test('the day is a UTC day when the database keeps another time zone', async () => {
  const singapore = await database.open();
  try {
    await singapore.query("set time zone 'Asia/Singapore'");
    const record = spending(1_000_000, singapore);
    clock.value = '2026-03-02T15:59:00Z';
    await record.reserve(call(500_000));
    // Midnight in Singapore has passed, but the UTC day has not ended.
    clock.value = '2026-03-02T16:01:00Z';
    await assert.rejects(record.reserve(call(600_000)), limitReached);
    clock.value = '2026-03-03T00:00:00Z';
    await record.reserve(call(1_000_000));
  } finally {
    await singapore.end();
  }
});

test('two factories on one database share the limit', async () => {
  const other = await database.open();
  try {
    await spending(1_000_000).reserve(call(800_000));
    await assert.rejects(spending(1_000_000, other).reserve(call(300_000)), limitReached);
    await spending(1_000_000, other).reserve(call(200_000));
  } finally {
    await other.end();
  }
});
