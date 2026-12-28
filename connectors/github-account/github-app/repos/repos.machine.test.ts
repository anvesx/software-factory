/** Which repos a person may pick, read page by page. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { page } from '../test-rig/fake-github.ts';
import { connected } from '../test-rig/fixtures.ts';

const grant = { token: 'ghu_person', expiresAt: '2026-05-01T18:00:00.000Z' };

const repo = (id: number, owner: string, changes: object = {}) => ({
  id,
  name: `repo-${id}`,
  full_name: `${owner}/repo-${id}`,
  private: true,
  owner: { login: owner, id: 1 },
  archived: false,
  disabled: false,
  default_branch: 'main',
  permissions: { admin: false, push: true, pull: true },
  ...changes,
});

type Asked = Parameters<typeof page>[2];

/** Each installation id with its repos. */
type Installations = Record<number, ReturnType<typeof repo>[]>;

function boards(installations: Installations) {
  return (base: string) => (asked: Asked) =>
    asked.login === `Bearer ${grant.token}`
      ? listed(installations, asked, base)
      : { status: 401, json: { message: 'no' } };
}

function listed(installations: Installations, asked: Asked, base: string) {
  const all = Object.keys(installations).map((id) => ({ id: Number(id), app_id: 4711 }));
  if (asked.path === '/user/installations') return page(all, 'installations', asked, base);
  const id = /^\/user\/installations\/(\d+)\/repositories$/.exec(asked.path)?.[1];
  return id ? page(installations[Number(id)] ?? [], 'repositories', asked, base) : undefined;
}

test('each repo comes with its own installation, and nothing GitHub adds', async (t) => {
  const { account } = await connected(t, boards({ 7: [repo(1, 'ana')], 8: [repo(2, 'team')] }));
  const same = { parentBranch: 'main', problem: null };
  assert.deepEqual(await account.repos(grant), [
    { installationId: 7, repositoryId: 1, owner: 'ana', repo: 'repo-1', ...same },
    { installationId: 8, repositoryId: 2, owner: 'team', repo: 'repo-2', ...same },
  ]);
});

test('every page of installations and of repos is read', async (t) => {
  const many = Array.from({ length: 230 }, (_, i) => repo(i + 1, 'ana'));
  const empty = Array.from({ length: 120 }, (_, i) => [i + 100, []]);
  const all = { ...Object.fromEntries(empty), 7: many, 999: [repo(5000, 'team')] };
  const { account } = await connected(t, boards(all));
  const found = await account.repos(grant);
  assert.equal(found.length, 231);
  assert.equal(new Set(found.map(({ repositoryId }) => repositoryId)).size, 231);
});

test('a repo the person may only read is left out', async (t) => {
  const readOnly = repo(1, 'ana', { permissions: { admin: false, push: false, pull: true } });
  const unknown = repo(2, 'ana', { permissions: undefined });
  const { account } = await connected(t, boards({ 7: [readOnly, unknown, repo(3, 'ana')] }));
  const names = (await account.repos(grant)).map(({ repo: name }) => name);
  assert.deepEqual(names, ['repo-3']);
});

test('an archived repo says why, and any default branch may be the parent branch', async (t) => {
  const archived = repo(1, 'ana', { archived: true });
  const master = repo(2, 'ana', { default_branch: 'master' });
  const { account } = await connected(t, boards({ 7: [archived, master] }));
  const [first, second] = await account.repos(grant);
  assert.match(first?.problem ?? '', /archived/i);
  assert.deepEqual([second?.problem, second?.parentBranch], [null, 'master']);
});

test('nothing installed gives an empty list', async (t) => {
  const { account } = await connected(t, boards({}));
  assert.deepEqual(await account.repos(grant), []);
});
