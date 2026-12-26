/** Opens every tile, menu and window, and looks for anything the factory does not know. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Page } from 'playwright-core';
import { browserFactory } from './factory.ts';
import { DEMO, everything, press, sees } from './look.ts';

/** Estimates, prices and helpers from the demo, and marks that must never reach the screen. */
const FALSE =
  /Infinity|NaN|undefined|\u2060|in GitHub|7 days|\$\d|scout|\d+ (?:of \d+ )?systems|[1-9]\d* people can|uses? this identity|runs without it|same sandbox|lasts one hour|when the run ends/i;
const ACTS = /^(sign|approve|github|pause|resume|stop|go:|start)/;
const QUESTIONS = [
  '',
  'cost',
  'systems',
  'who can approve',
  'who am i',
  'why',
  'how long',
  'take over',
];

async function isTrue(page: Page, where: string): Promise<void> {
  const words = await everything(page);
  assert.doesNotMatch(words, FALSE, where);
  assert.doesNotMatch(words, DEMO, where);
}

async function openEverything(page: Page, screen: string): Promise<number> {
  const names = await page
    .locator('[data-do]')
    .evaluateAll((all) => [...new Set(all.map((one) => one.getAttribute('data-do') ?? ''))]);
  let opened = 0;
  for (const name of names.filter((one) => !ACTS.test(one))) {
    const button = page.locator(`[data-do="${name}"]`).first();
    if (!(await button.isVisible())) continue;
    await button.dispatchEvent('click');
    await page.waitForTimeout(150);
    await isTrue(page, `${screen}: ${name}`);
    await page.keyboard.press('Escape');
    opened += 1;
  }
  return opened;
}

test('nothing on any screen claims what is not known', { timeout: 240_000 }, async (t) => {
  const factory = await browserFactory(t);
  await factory.planned();
  const { page, errors, close } = await factory.open('approver');
  await sees(page, 'The plan for V1-900 is ready');
  for (const screen of ['Live', 'Connectors', 'Access']) {
    await page.getByRole('button', { name: screen, exact: true }).first().click();
    await page.locator(`body.r-${screen.toLowerCase()}`).waitFor();
    await page.waitForTimeout(1500);
    assert.ok((await openEverything(page, screen)) > 3, `${screen} has things to open`);
    for (const question of QUESTIONS) {
      await page.keyboard.press('ControlOrMeta+k');
      await page.keyboard.type(question);
      await page.waitForTimeout(150);
      await isTrue(page, `${screen} command window: ${question}`);
      await page.keyboard.press('Escape');
    }
  }
  assert.deepEqual(errors, []);
  await close();
});

test('a ticket that uses the same words as the demo is shown as written', async (t) => {
  const title = 'Wait 7 days, 6 steps, 3 files, about $4.10, low risk. in GitHub';
  const factory = await browserFactory(t);
  const { page, close } = await factory.open('owner');
  await page.route('**/api/tickets', async (route) => {
    const tickets = (await (await route.fetch()).json()) as object[];
    await route.fulfill({ json: tickets.map((one) => ({ ...one, title })) });
  });
  await sees(page, title);
  await press(page, /^Start V1-900/);
  await close();
});
