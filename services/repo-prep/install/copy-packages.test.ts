/** The copy must work on a Mac and on Linux, where `cp` takes other flags. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstat, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { tempDir } from '#packages/test-kit/repo.ts';
import { copyPackages } from './copy-packages.ts';

test('each system gets the flag its own cp knows', () => {
  const ends = ['/kept/node_modules', 'node_modules'];
  assert.deepEqual(copyPackages('/kept', 'darwin'), ['cp', '-Rc', ...ends]);
  assert.deepEqual(copyPackages('/kept', 'linux'), ['cp', '-R', '--reflink=auto', ...ends]);
});

test('it runs here, and links between packages stay links', async () => {
  const [kept, room] = [await tempDir(), await tempDir()];
  await mkdir(path.join(kept, 'node_modules/tool'), { recursive: true });
  await writeFile(path.join(kept, 'node_modules/tool/index.js'), 'one');
  await symlink('tool', path.join(kept, 'node_modules/alias'));

  const [program = '', ...args] = copyPackages(kept);
  const { status, stderr } = spawnSync(program, args, { cwd: room, encoding: 'utf8' });

  assert.equal(status, 0, stderr);
  assert.equal(await readFile(path.join(room, 'node_modules/alias/index.js'), 'utf8'), 'one');
  assert.ok((await lstat(path.join(room, 'node_modules/alias'))).isSymbolicLink());
});
