/** A server that fails or goes quiet is said out loud. The page is never just empty. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browserFactory } from '../rig/factory.ts';
import { sees } from '../rig/look.ts';

test('a server that fails at first shows a message, then the page', async (t) => {
  const factory = await browserFactory(t);
  for (const path of ['**/api/session', '**/api/runs']) {
    const { page, close } = await factory.open('viewer');
    await page.route(path, (route) => route.fulfill({ status: 500, json: { error: 'down' } }));
    await page.reload();
    await sees(page, 'The factory is not answering.');
    // Nothing has been sent yet, so the page may not speak of what the factory sent.
    assert.equal(await page.getByText('the last state the factory sent').count(), 0, path);
    await page.unroute(path);
    await sees(page, 'No runs yet');
    assert.equal(await page.locator('#offline').count(), 0, path);
    await close();
  }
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

test('a session that ends while the server is down leads to sign-in, not to a wait', async (t) => {
  const factory = await browserFactory(t);
  const { page, close } = await factory.open('viewer');
  let status = 500;
  await page.route('**/api/runs', (route) => route.fulfill({ status, json: { error: 'no' } }));
  await page.reload();
  await sees(page, 'The factory is not answering.');
  status = 401;
  await sees(page, 'Your session ended. Sign in again.');
  assert.equal(await page.locator('#offline').count(), 0);
  // The factory did answer, so the page may not say the connection is lost.
  assert.equal(await page.getByText('Lost the live feed').count(), 0);
  await close();
});
