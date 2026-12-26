/** Reading one file of a repo through GitHub's API, without a copy of the repo. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GitHubFailed } from './api.ts';
import { repoFileReader } from './read-file.ts';

const TOKEN = 'ghs_secret123';
const ROOT = 'https://api.github.com/repos/ana/shop';
const base64 = (text: string) => Buffer.from(text).toString('base64');

/** GitHub, answering only the addresses it is given. */
function reader(answers: Record<string, unknown>) {
  const logins: (string | null)[] = [];
  const fetch = async (url: unknown, request?: RequestInit) => {
    logins.push(new Headers(request?.headers).get('authorization'));
    const answer = answers[String(url)];
    if (answer === undefined) return Response.json({ message: 'Not Found' }, { status: 404 });
    return answer instanceof Response ? answer : Response.json(answer);
  };
  const read = repoFileReader({ owner: 'ana', repo: 'shop', token: async () => TOKEN, fetch });
  return { read, logins };
}

test('a file comes back as its text', async () => {
  // GitHub breaks base64 into lines.
  const content = base64('{"name":"café"}').replace(/(.{8})/g, '$1\n');
  const file = { type: 'file', encoding: 'base64', content, sha: 'a1' };
  const { read, logins } = reader({ [`${ROOT}/contents/package.json`]: file });
  assert.equal(await read('package.json'), '{"name":"café"}');
  assert.deepEqual(logins, [`Bearer ${TOKEN}`]);
});

test('an empty file is empty text, not a missing file', async () => {
  const file = { type: 'file', encoding: 'base64', content: '', sha: 'a1' };
  const { read } = reader({ [`${ROOT}/contents/.npmrc`]: file });
  assert.equal(await read('.npmrc'), '');
});

test('a file that is not there is null', async () => {
  assert.equal(await reader({}).read('factory.json'), null);
});

test('a folder or a link to another repo is null', async () => {
  const { read } = reader({
    [`${ROOT}/contents/tools`]: [{ type: 'file', name: 'gate.ts' }],
    [`${ROOT}/contents/vendor`]: { type: 'submodule', sha: 'b2' },
  });
  assert.equal(await read('tools'), null);
  assert.equal(await read('vendor'), null);
});

test('a file over 1 MB is read from its blob', async () => {
  const { read } = reader({
    [`${ROOT}/contents/pnpm-lock.yaml`]: { type: 'file', encoding: 'none', content: '', sha: 'c3' },
    [`${ROOT}/git/blobs/c3`]: {
      encoding: 'base64',
      content: base64('lockfileVersion: 9'),
      sha: 'c3',
    },
  });
  assert.equal(await read('pnpm-lock.yaml'), 'lockfileVersion: 9');
});

test('folders in a path stay folders, other characters are escaped', async () => {
  const file = { type: 'file', encoding: 'base64', content: base64('x'), sha: 'a1' };
  const { read } = reader({ [`${ROOT}/contents/tools/a%20b%3F.ts`]: file });
  assert.equal(await read('tools/a b?.ts'), 'x');
});

test('any other failure is an error that does not show the login', async () => {
  const { read } = reader({
    [`${ROOT}/contents/package.json`]: new Response(`no entry for ${TOKEN}`, { status: 403 }),
  });
  await assert.rejects(read('package.json'), (error) => {
    assert(error instanceof GitHubFailed);
    assert.equal(error.status, 403);
    assert.doesNotMatch(error.message, /ghs_/);
    return true;
  });
});

test('a missing blob is a failure, not a missing file', async () => {
  const { read } = reader({
    [`${ROOT}/contents/big.txt`]: { type: 'file', encoding: 'none', content: '', sha: 'gone' },
  });
  await assert.rejects(read('big.txt'), GitHubFailed);
});

test('an answer in a shape nobody knows is a failure', async () => {
  const { read } = reader({ [`${ROOT}/contents/package.json`]: { type: 'file', content: 5 } });
  await assert.rejects(read('package.json'), GitHubFailed);
});
