/** Reading how many tokens an answer used, in each shape that Google sends. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokensUsed } from './usage.ts';

const USED = {
  promptTokenCount: 100,
  toolUsePromptTokenCount: 5,
  candidatesTokenCount: 20,
  thoughtsTokenCount: 30,
  cachedContentTokenCount: 90,
};
const COUNT = { input: 105, output: 50 };
const part = (usageMetadata?: unknown) => JSON.stringify({ candidates: [], usageMetadata });

test('one JSON answer: thinking counts as output, cached tokens count in full', () => {
  assert.deepEqual(tokensUsed(part(USED)), COUNT);
  assert.deepEqual(tokensUsed(JSON.stringify(JSON.parse(part(USED)), null, 2)), COUNT);
});

test('a streamed answer: the last count is the total', () => {
  const first = part({ promptTokenCount: 100 });
  for (const end of ['\r\n\r\n', '\n\n']) {
    assert.deepEqual(tokensUsed(`data: ${first}${end}data: ${part(USED)}${end}`), COUNT);
    assert.deepEqual(tokensUsed(`data: ${part(USED)}${end}data: ${part()}${end}`), COUNT);
  }
  assert.deepEqual(tokensUsed(`[${first},\r\n${part(USED)}]`), COUNT);
});

test('a count that is left out is zero', () => {
  assert.deepEqual(tokensUsed(part({ promptTokenCount: 7 })), { input: 7, output: 0 });
});

test('words that the model wrote are never read as a count', () => {
  const text = part({ promptTokenCount: 1 });
  const answer = JSON.stringify({ candidates: [{ text }, { usageMetadata: USED }] });
  assert.equal(tokensUsed(answer), null);
});

test('no count, or a nonsense one, is unknown and not zero', () => {
  const nonsense = [{}, { promptTokenCount: -1 }, { promptTokenCount: '9' }, null, 7];
  for (const usage of nonsense) assert.equal(tokensUsed(part(usage)), null);
  const negative = { promptTokenCount: 5, candidatesTokenCount: -100 };
  assert.equal(tokensUsed(part(negative)), null);
  for (const text of ['', 'busy', '[]', 'null', 'data: {broken', part()]) {
    assert.equal(tokensUsed(text), null, text);
  }
});
