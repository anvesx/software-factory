/** The daily Gemini limit in factory.env: how it is written, and what is refused. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { factoryEnv } from './factory-env.ts';
import { envFile, FULL } from './factory-env-rig.ts';

for (const [written, micros] of [
  ['0', 0],
  ['2.50', 2_500_000],
  ['0.29', 290_000],
  ['250', 250_000_000],
] as const) {
  test(`a limit of ${written} dollars is read exactly`, async (t) => {
    const env = await factoryEnv(await envFile(t, { ...FULL, GEMINI_DAILY_LIMIT_USD: written }));
    assert.equal(env.dailyLimitMicros, micros);
  });
}

test('a blank limit is the same as none: 1,000 dollars', async (t) => {
  const env = await factoryEnv(await envFile(t, { ...FULL, GEMINI_DAILY_LIMIT_USD: '' }));
  assert.equal(env.dailyLimitMicros, 1_000_000_000);
});

for (const written of ['-1', 'ten', '1e3', '10.555', '$10', 'Infinity', '1,000', '9999999']) {
  test(`a limit of ${written} stops the start instead of being guessed`, async (t) => {
    const file = await envFile(t, { ...FULL, GEMINI_DAILY_LIMIT_USD: written });
    await assert.rejects(factoryEnv(file), (error: Error) => {
      assert.equal(error.name, 'BadFactoryEnv');
      assert.match(error.message, /GEMINI_DAILY_LIMIT_USD/);
      assert.ok(!error.message.includes(written));
      return true;
    });
  });
}
