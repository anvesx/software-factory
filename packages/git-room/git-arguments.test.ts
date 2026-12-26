/** Any program on this machine can read a command line, so a login may only be in git's environment. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const folder = await mkdtemp(path.join(tmpdir(), 'fake-git-'));
after(() => rm(folder, { recursive: true, force: true }));
const script = `#!${process.execPath}
require('node:fs').writeFileSync(${JSON.stringify(`${folder}/call.json`)},
  JSON.stringify({ args: process.argv.slice(2), env: process.env }));
`;
await writeFile(`${folder}/git`, script, { mode: 0o755 });
// git.ts copies PATH when it is loaded, so the fake has to be there first.
process.env.PATH = `${folder}:${process.env.PATH}`;
const { git } = await import('./git.ts');

type Call = { args: string[]; env: Record<string, string> };
async function call(...args: string[]): Promise<Call> {
  await git(args);
  return JSON.parse(await readFile(`${folder}/call.json`, 'utf8'));
}

test('the login moves from the address to the environment, for that server only', async () => {
  const { args, env } = await call(
    'push',
    'https://x-access-token:SECRET@github.com/a/b.git',
    'x:y',
  );
  assert.deepEqual(args.slice(-3), ['push', 'https://github.com/a/b.git', 'x:y']);
  assert.doesNotMatch(args.join(' '), /SECRET|Authorization/i);
  const basic = Buffer.from('x-access-token:SECRET').toString('base64');
  assert.equal(env.GIT_CONFIG_COUNT, '1');
  assert.equal(env.GIT_CONFIG_KEY_0, 'http.https://github.com/.extraHeader');
  assert.equal(env.GIT_CONFIG_VALUE_0, `Authorization: Basic ${basic}`);
});

test('a port stays part of the server', async () => {
  const { env } = await call('fetch', 'http://u:p@127.0.0.1:8080/b.git');
  assert.equal(env.GIT_CONFIG_KEY_0, 'http.http://127.0.0.1:8080/.extraHeader');
});

test('everything without a login is passed on as it is', async () => {
  const given = ['commit', '-m', 'See https://example.com/a@b', 'https://github.com/a/b.git'];
  const { args, env } = await call(...given);
  assert.deepEqual(args.slice(-4), given);
  assert.equal(env.GIT_CONFIG_COUNT, undefined);
});
