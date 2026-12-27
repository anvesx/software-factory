/** What a call costs, checked by hand against Google's price page. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { costMicros, worstCaseMicros } from './prices.ts';

const MILLION = { input: 1_000_000, output: 1_000_000 };
const body = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

test('each model costs what the price page says', () => {
  const small = { input: 100_000, output: 100_000 };
  assert.equal(costMicros('gemini-3.5-flash', 'global', MILLION), 10_500_000);
  assert.equal(costMicros('gemini-3.5-flash-lite', 'global', MILLION), 2_800_000);
  assert.equal(costMicros('gemini-3.1-flash-lite', 'global', MILLION), 1_750_000);
  assert.equal(costMicros('gemini-3.8-flash', 'global', MILLION), 9_000_000);
  assert.equal(costMicros('gemini-3.1-pro-preview', 'global', small), 1_400_000);
});

test('Gemini Pro costs more once the question passes 200,000 tokens', () => {
  const cost = (input: number) =>
    costMicros('gemini-3.1-pro-preview', 'global', { input, output: 1000 });
  assert.equal(cost(200_000), 412_000);
  assert.equal(cost(200_001), 818_004);
});

test('a region costs a tenth more than global', () => {
  assert.equal(costMicros('gemini-3.5-flash', 'us-east1', MILLION), 11_550_000);
});

test('a part of a micro is rounded up, and nothing costs nothing', () => {
  assert.equal(costMicros('gemini-3.5-flash', 'global', { input: 1, output: 0 }), 2);
  assert.equal(costMicros('gemini-3.5-flash', 'global', { input: 0, output: 0 }), 0);
});

test('a model without a price has no cost', () => {
  for (const name of ['gemini-9', 'constructor', '__proto__', 'gemini-3.5-flash-x']) {
    assert.equal(costMicros(name, 'global', MILLION), null);
    assert.equal(worstCaseMicros(name, 'global', body({})), null);
  }
});

test('the worst case is one token for each byte, plus the longest answer allowed', () => {
  const worst = (value: unknown) => worstCaseMicros('gemini-3.5-flash', 'global', body(value));
  // {} is 2 bytes: 2 x 1.5, plus 65,536 x 9.
  assert.equal(worst({}), 589_827);
  // 42 bytes: 42 x 1.5 = 63, plus 100 x 9.
  assert.equal(worst({ generationConfig: { maxOutputTokens: 100 } }), 963);
  // 61 bytes: 91.5, plus 3 answers of 100 tokens.
  assert.equal(worst({ generationConfig: { maxOutputTokens: 100, candidateCount: 3 } }), 2792);
});

test('a nonsense answer length counts as the longest answer', () => {
  for (const maxOutputTokens of [0, -5, 1.5, '100', null]) {
    const cost = worstCaseMicros(
      'gemini-3.5-flash',
      'global',
      body({ generationConfig: { maxOutputTokens } }),
    );
    assert.ok((cost ?? 0) > 589_800, String(maxOutputTokens));
  }
});

test('a body that is not JSON still has a worst case', () => {
  for (const text of ['not json', '', 'null', '[]', '{"generationConfig":7}']) {
    const cost = worstCaseMicros('gemini-3.5-flash', 'global', new TextEncoder().encode(text));
    assert.ok((cost ?? 0) >= 589_824, text);
  }
});
