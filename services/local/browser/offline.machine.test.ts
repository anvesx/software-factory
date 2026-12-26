/** A server that fails or goes quiet is said out loud. The page is never just empty. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browserFactory } from './factory.ts';
import { sees } from './look.ts';

test('a server that cannot say who this is shows a message, then the page', async (t) => {
  const factory = await browserFactory(t);
  const { page, close } = await factory.open('viewer');
  let failures = 0;
  await page.route('**/api/session', (route) =>
    failures++ < 1 ? route.fulfill({ status: 500, json: { error: 'down' } }) : route.continue(),
  );
  await page.reload();
  await sees(page, 'The factory is not answering.');
  await sees(page, 'No runs yet');
  assert.equal(await page.locator('#offline').count(), 0);
  await close();
});

test('a server that goes quiet is said out loud, whichever request it is', async (t) => {
  const factory = await browserFactory(t);
  for (const path of ['**/api/session', '**/api/runs']) {
    const { page, close } = await factory.open('viewer');
    // The request is taken and never answered.
    await page.route(path, () => undefined);
    await page.reload();
    await sees(page, 'The factory is not answering.');
    await page.unroute(path);
    await sees(page, 'No runs yet');
    assert.equal(await page.locator('#offline').count(), 0, path);
    await close();
  }
});
