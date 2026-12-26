// Shows that no test run outlives the tool.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { sample } from './sample.ts';

/** The test writes its process id outside the repo, then hangs only when the code is broken. */
const files = (note: string) => ({
  'src/on.ts': 'export const on = true;\n',
  'src/on.test.ts': `import { writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { on } from './on.ts';
test('on', () => {
  if (on) return;
  writeFileSync(${JSON.stringify(note)}, String(process.pid));
  for (;;);
});
`,
});

test('a test run stopped for taking too long is really gone', async (t) => {
  const note = join(tmpdir(), `pid-${process.pid}`);
  t.after(() => rmSync(note, { force: true }));
  const repo = sample(t, files(note));
  const { code, output } = await repo.start('--min-seconds', '2', 'src/on.ts').done;
  assert.equal(code, 0, output);
  assert.ok(existsSync(note), 'the broken code never ran');
  const pid = Number(readFileSync(note, 'utf8'));
  assert.equal(await outlived(pid), false);
});

test('Ctrl-C ends the test runs that are going on', async (t) => {
  const note = join(tmpdir(), `pid-stopped-${process.pid}`);
  t.after(() => rmSync(note, { force: true }));
  const run = sample(t, files(note)).start('--min-seconds', '60', 'src/on.ts');
  while (!existsSync(note)) await new Promise((resolve) => setTimeout(resolve, 50));
  run.child.kill('SIGINT');
  assert.equal((await run.done).code, 130);
  const pid = Number(readFileSync(note, 'utf8'));
  assert.equal(await outlived(pid), false);
});

/** The system needs a moment to clear away a stopped process. One that stays is stopped here. */
async function outlived(pid: number): Promise<boolean> {
  for (let tries = 0; tries < 40 && isRunning(pid); tries++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const survived = isRunning(pid);
  if (survived) process.kill(pid, 'SIGKILL');
  return survived;
}

function isRunning(pid: number): boolean {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}
