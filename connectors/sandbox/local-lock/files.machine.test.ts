import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { tempDir } from '#packages/test-kit/repo.ts';
import { run, sh } from './probe.ts';

async function twoRuns() {
  const home = await tempDir();
  const [own, other] = [path.join(home, 'a'), path.join(home, 'b')];
  await mkdir(own);
  await mkdir(other);
  await writeFile(path.join(other, 'secret'), 'theirs');
  return { home, own, other };
}

test('a command can write in its own folder and cannot write beside it', async () => {
  const { home, own, other } = await twoRuns();
  const link = path.join(await tempDir(), 'link');
  await symlink(own, link);
  const script = sh(`echo mine > mine && echo sneaky > ${other}/new`);
  const locked = await run({ cwd: link, writable: [link], ...script });
  assert.notEqual(locked.exitCode, 0);
  assert.equal(existsSync(path.join(own, 'mine')), true);
  assert.equal(existsSync(path.join(other, 'new')), false);

  const allowed = await run({ cwd: own, writable: [home], ...script });
  assert.equal(allowed.exitCode, 0, allowed.output);
});

test("a command cannot read another run's folder under a private folder", async () => {
  const { home, own, other } = await twoRuns();
  await writeFile(path.join(own, 'main.js'), 'console.log("loaded")');
  const read = { cwd: own, ...sh(`cat ${other}/secret`) };
  const locked = await run({ ...read, privateDirs: [home] });
  assert.notEqual(locked.exitCode, 0);
  assert.doesNotMatch(locked.output, /theirs/);
  assert.equal((await run(read)).output, 'theirs');

  const args = [path.join(own, 'main.js')];
  const loaded = await run({ cwd: own, privateDirs: [home], command: process.execPath, args });
  assert.equal(loaded.output, 'loaded\n');
});

test('each run gets a temp folder it can write, removed afterwards', async () => {
  const cwd = await tempDir();
  const { exitCode, output } = await run({ cwd, ...sh('echo x > $TMPDIR/x && echo $TMPDIR') });
  assert.equal(exitCode, 0, output);
  assert.equal(existsSync(output.trim()), false);
});
