import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal } from '../accounts/api.ts';
import { fakeWire } from '../fake-wire.ts';
import { at, detail, summary } from '../runs/sample.ts';
import { makeRefresh } from './refresh.ts';

test('the first answer selects a run and loads everything about it', async () => {
  const { wire, S } = fakeWire();
  wire.app.DB.runs = [];
  await makeRefresh(wire)();
  assert.equal(S.sel, wire.app.DB.runs[0]?.id);
  assert.notEqual(wire.app.cur()?.detail, null);
});

test('a lost server marks the feed lost and keeps what was last known', async () => {
  const { wire, S } = fakeWire(new Refusal(0, 'The console cannot reach the server.'));
  const before = wire.app.DB.runs;
  await makeRefresh(wire)();
  assert.equal(S.feed, 'lost');
  assert.equal(wire.app.DB.runs, before);
});

test('asking while signed out does nothing, and asking works again after sign-in', async () => {
  const { wire, S } = fakeWire();
  const refresh = makeRefresh(wire);
  S.auth = 'out';
  await refresh();
  assert.equal(S.sel, '');
  S.auth = 'in';
  await refresh();
  assert.notEqual(S.sel, '');
});

test('two calls at once ask the server one after the other', async () => {
  const { wire } = fakeWire();
  let open = 0;
  let most = 0;
  let asked = 0;
  const get = wire.api.get;
  wire.api.get = async <T>(path: string): Promise<T> => {
    if (path === '/api/runs') asked += 1;
    most = Math.max(most, path === '/api/runs' ? ++open : open);
    const found = await get<T>(path);
    if (path === '/api/runs') open -= 1;
    return found;
  };
  const refresh = makeRefresh(wire);
  await Promise.all([refresh(), refresh()]);
  assert.deepEqual({ asked, most }, { asked: 2, most: 1 });
});

test('the page draws runs that wait for a person first, then the newest', async () => {
  const { wire } = fakeWire();
  const old = summary({ id: 'old', ticketId: 'V1-901', updatedAt: at(1) });
  const late = summary({ id: 'late', ticketId: 'V1-902', updatedAt: at(9) });
  const asks = summary({ id: 'asks', ticketId: 'V1-903', updatedAt: at(0), status: 'waiting' });
  const answers: Record<string, unknown> = { '/api/runs': [old, late, asks], '/api/tickets': [] };
  wire.api.get = async <T>(path: string) => (answers[path] ?? detail(late)) as T;
  await makeRefresh(wire)();
  assert.deepEqual(
    wire.app.DB.runs.map((run) => run.id),
    ['V1-903', 'V1-902', 'V1-901'],
  );
  assert.equal(wire.app.cur()?.serverId, 'late');
});
