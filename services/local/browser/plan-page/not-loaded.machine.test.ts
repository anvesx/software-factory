/** A file of the page that does not load is said on the page, never left as a blank screen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Page } from 'playwright-core';
import { browserFactory } from '../rig/factory.ts';

test('the console and the plan page both say when a file did not load', async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page } = await factory.open('approver');
  await page.route('**/panels.js', (route) => route.abort());
  await page.route('**/lib/marked.js', (route) => route.abort());
  await page.reload();
  await saysNotLoaded(page);
  await page.goto(new URL(`/plan.html?run=${run.id}`, page.url()).href);
  await saysNotLoaded(page);
  assert.equal(await page.locator('#plan h2').count(), 0);
});

async function saysNotLoaded(page: Page): Promise<void> {
  const alert = page.locator('#offline');
  await alert.waitFor();
  assert.match(await alert.innerText(), /did not load. Reload the page/);
}
