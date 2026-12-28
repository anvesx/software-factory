/** The three reading tools: what they answer, their size limits, and what they refuse. */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { searchText } from './search-text.ts';
import { listFiles, readText } from './tools.ts';

async function folder(t: TestContext) {
  const outside = await realpath(await mkdtemp(path.join(tmpdir(), 'tools-')));
  t.after(() => rm(outside, { recursive: true, force: true }));
  const root = path.join(outside, 'root');
  await mkdir(path.join(root, 'src'), { recursive: true });
  await mkdir(path.join(root, 'node_modules'));
  await writeFile(path.join(outside, 'secret.txt'), 'needle secret');
  // Its path starts with the root's path, which a plain prefix check would let through.
  await mkdir(path.join(outside, 'root-twin'));
  await writeFile(path.join(outside, 'root-twin', 'x.txt'), 'needle twin');
  await writeFile(path.join(root, 'a.txt'), 'one\nneedle two');
  await writeFile(path.join(root, 'src', 'b.txt'), 'a.b needle');
  await writeFile(path.join(root, 'node_modules', 'c.txt'), 'needle');
  await symlink('../secret.txt', path.join(root, 'link.txt'));
  await symlink('..', path.join(root, 'up'));
  return root;
}

test('list_files names one folder, with a slash after each folder', async (t) => {
  const root = await folder(t);
  assert.deepEqual(await listFiles(root, 'src'), ['b.txt']);
  assert.deepEqual(await listFiles(root, '.'), ['a.txt', 'link.txt', 'src/', 'up']);
});

test('read_file and search_text go no further than 100 KB into a file', async (t) => {
  const root = await folder(t);
  assert.equal(await readText(root, 'src/b.txt'), 'a.b needle');
  await writeFile(path.join(root, 'big.txt'), `early\n${'x'.repeat(100 * 1024)}\nlate`);
  assert.equal((await readText(root, 'big.txt')).length, 100 * 1024);
  assert.deepEqual(await searchText(root, 'early', '.'), ['big.txt:1: early']);
  assert.deepEqual(await searchText(root, 'late', '.'), []);
});

test('search_text finds plain text by file and line, not outside and not in packages', async (t) => {
  const root = await folder(t);
  assert.deepEqual(await searchText(root, 'needle', '.'), [
    'a.txt:2: needle two',
    'src/b.txt:1: a.b needle',
  ]);
  assert.deepEqual(await searchText(root, 'a.b', 'src'), ['src/b.txt:1: a.b needle']);
  assert.deepEqual(await searchText(root, 'aXb', '.'), []);
});

test('search_text stops at 200 lines', async (t) => {
  const root = await folder(t);
  await writeFile(path.join(root, 'many.txt'), 'match\n'.repeat(250));
  assert.equal((await searchText(root, 'match', '.')).length, 200);
});

for (const name of [
  '../secret.txt',
  '/etc/hosts',
  'link.txt',
  'up/secret.txt',
  '../root-twin/x.txt',
]) {
  test(`no tool goes to ${name}`, async (t) => {
    const root = await folder(t);
    await assert.rejects(readText(root, name), /outside the folder/);
    await assert.rejects(searchText(root, 'needle', name), /outside the folder/);
    await assert.rejects(
      listFiles(root, path.dirname(name) === '.' ? 'up' : path.dirname(name)),
      /outside the folder/,
    );
  });
}

test('a missing file is an error that names it', async (t) => {
  await assert.rejects(readText(await folder(t), 'gone.txt'), /gone\.txt/);
});
