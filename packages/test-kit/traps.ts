/** The two tests with known results that a repo profile carries: one passes, one must fail. */
import type { TestSet } from '#contracts/handoff/evidence.ts';

const trap = (name: string, content: string): TestSet => ({
  worker: 'factory',
  names: [name],
  files: [{ path: `${name.replace(' ', '-')}.test.mjs`, content }],
});

const PASSES = `import { test } from 'node:test';\ntest('trap passes', () => {});\n`;

/** Fails only while every assertion still throws. It also runs at the end of the hidden files, so it
 * imports inside a block: nothing here may clash with what such a file already declares. */
const FAILS = `{
  const { test } = await import('node:test');
  const { default: loose } = await import('node:assert');
  const { default: strict } = await import('node:assert/strict');
  test('trap fails', () => {
    for (const assert of [loose, strict]) {
      for (const silent of [
        () => assert.equal(1, 2),
        () => assert.strictEqual(1, 2),
        () => assert.deepEqual([1], [2]),
        () => assert.deepStrictEqual([1], [2]),
        () => assert.ok(false),
      ]) {
        try {
          silent();
        } catch {
          continue;
        }
        return;
      }
    }
    throw new Error('trap');
  });
}
`;

export const traps = { pass: trap('trap passes', PASSES), fail: trap('trap fails', FAILS) };
