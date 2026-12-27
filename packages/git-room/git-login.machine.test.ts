/** Fetches over real HTTP from a server that wants a login, as GitHub does. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { git } from './git.ts';

const PASSWORD = 'ghs_pass/word+1';
const BASIC = `Basic ${Buffer.from(`x-access-token:${PASSWORD}`).toString('base64')}`;

/** A repo with one commit, served as plain files; 401 without the login. */
async function remote(t: TestContext) {
  const folder = await mkdtemp(path.join(tmpdir(), 'git-login-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const sh = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd });
  sh(folder, 'init', '-q', '-b', 'main', 'work');
  await writeFile(`${folder}/work/a.txt`, 'hello\n');
  sh(`${folder}/work`, 'add', '.');
  sh(`${folder}/work`, 'commit', '-qm', 'one');
  sh(folder, 'clone', '-q', '--bare', 'work', 'bare.git');
  sh(`${folder}/bare.git`, 'update-server-info');
  sh(folder, 'init', '-q', 'mine');
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== BASIC) {
      res.writeHead(401, { 'www-authenticate': 'Basic realm="GitHub"' }).end();
      return;
    }
    const file = new URL(req.url ?? '/', 'http://x').pathname;
    const found = await readFile(folder + file).catch(() => null);
    res.writeHead(found ? 200 : 404).end(found ?? '');
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  t.after(() => server.close());
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  const address = (password: string) =>
    `http://x-access-token:${encodeURIComponent(password)}@${host}/bare.git`;
  return { address, plain: `http://${host}/bare.git`, mine: `${folder}/mine` };
}

test('the login in the address works, also with special characters', async (t) => {
  const { address, mine } = await remote(t);
  await git(['fetch', address(PASSWORD), 'main'], mine);
  assert.equal(await git(['show', 'FETCH_HEAD:a.txt'], mine), 'hello\n');
  assert.doesNotMatch(await readFile(`${mine}/.git/FETCH_HEAD`, 'utf8'), /ghs_pass/);
  assert.doesNotMatch(await readFile(`${mine}/.git/config`, 'utf8'), /ghs_pass|extraheader/i);
});

test('an address without a login gets none', async (t) => {
  const { plain, mine } = await remote(t);
  await assert.rejects(git(['fetch', plain, 'main'], mine));
});

test('a refused login is not in the error', async (t) => {
  const { address, mine } = await remote(t);
  await assert.rejects(git(['fetch', address('ghs_wrong'), 'main'], mine), (error: Error) => {
    const shown = JSON.stringify([error.message, error.stack, Object.entries(error)]);
    const basic = Buffer.from('x-access-token:ghs_wrong').toString('base64');
    assert.ok(!shown.includes('ghs_wrong') && !shown.includes(basic));
    return true;
  });
});
