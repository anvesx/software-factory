/** Covers being sent to sign in: once, with the page remembered, and coming back to it once. */
import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { api } from '../api.ts';
import { forgetPath, pendingPath } from './return-path.ts';

let visited: string[];
let shown: (() => void) | undefined;

function openAt(pathname: string, search = '') {
  visited = [];
  shown?.();
  const kept = new Map<string, string>();
  const window = {
    location: { pathname, search, assign: (to: string) => visited.push(to) },
    sessionStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
      removeItem: (key: string) => kept.delete(key),
    },
    addEventListener: (_: string, listener: () => void) => {
      shown = listener;
    },
  };
  Object.assign(globalThis, { window });
}

const answer = (status: number) => {
  globalThis.fetch = async () => Response.json({ error: 'Please sign in.' }, { status });
};

beforeEach(() => openAt('/t/12', '?panel=plan'));

test('several refused requests send the person to sign in once, page remembered', async () => {
  answer(401);
  const asked = await Promise.allSettled([api('/a'), api('/b'), api('/c')]);
  assert.ok(asked.every(({ status }) => status === 'rejected'));
  assert.deepEqual(visited, ['/signin']);
  assert.equal(pendingPath(), '/t/12?panel=plan');
  forgetPath();
  assert.equal(pendingPath(), null);
});

test('a role that is not enough sends nobody away', async () => {
  answer(403);
  await assert.rejects(api('/a'), { status: 403 });
  assert.deepEqual(visited, []);
});

test('the sign-in page itself never sends anybody to sign in', async () => {
  openAt('/signin');
  answer(401);
  await assert.rejects(api('/a'));
  assert.deepEqual(visited, []);
});

test('with storage blocked the person still gets to sign in', async () => {
  const refuse = () => {
    throw new Error('blocked');
  };
  Object.assign(globalThis.window.sessionStorage, { getItem: refuse, setItem: refuse });
  answer(401);
  await assert.rejects(api('/a'), { status: 401 });
  assert.deepEqual(visited, ['/signin']);
  assert.equal(pendingPath(), null);
});
