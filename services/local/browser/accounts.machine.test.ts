/** People sign in with Google, an admin gives roles, an owner connects both accounts, a card starts a run. */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Page } from 'playwright-core';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { GEMINI_TOKEN } from '../stand-ins/gemini.ts';
import { internet } from '../stand-ins/internet.ts';
import { testFactory } from '../test-factory.ts';
import { up } from '../up.ts';
import { openBrowser, person } from './browser.ts';
import { press, sees } from './look.ts';
import { outsidePages } from './outside-pages.ts';

const ADMIN = 'admin@factory.local';
const NEWCOMER = 'newcomer@factory.local';

/** The factory exactly as `pnpm factory up` builds it, with only the internet replaced. */
async function realFactory(t: TestContext, boardEmail: string) {
  const made = await testFactory();
  const outside = internet(made.remotePath, boardEmail);
  const running = await up(made.settings, {
    fetch: outside.fetch,
    googleToken: async () => GEMINI_TOKEN,
    remoteUrlFor: () => made.settings.repo.remoteUrl,
  });
  const browser = await openBrowser();
  t.after(async () => {
    await browser.close();
    await running.stop();
    await made.drop();
  });
  const visit = async (email: string, film?: string) => {
    const visitor = await person(browser, running.url, film ? { film } : {});
    await outsidePages(visitor.page, email);
    return visitor;
  };
  return { outside, visit };
}

async function signIn(page: Page, email: string) {
  await press(page, /Continue with Google/);
  await page.getByRole('link', { name: `Continue as ${email}` }).click();
}

const picture = async (page: Page, name: string) => {
  const folder = process.env.FACTORY_PICTURES;
  if (!folder) return;
  await sleep(2500);
  await page.screenshot({ path: `${folder}/${name}.png` });
};

/** A button of the open panel. The screen behind it can have one with the same words. */
const inPanel = (page: Page, action: string) => page.locator(`[data-do^="${action}"]`).first();

/** Opens a screen from the menu, then one box on it. */
async function openPanel(page: Page, screen: 'Access' | 'Connectors', box: string) {
  await page.getByRole('button', { name: screen, exact: true }).first().click();
  await page.locator(`[data-do="tile:${box}"]`).first().click();
}

/** Cards assigned before the first look count as old, so the new one must come after it. */
async function seen(looks: () => number) {
  for (let i = 0; i < 60 && looks() === 0; i++) await sleep(500);
  assert.ok(looks() > 0, 'the watcher never read the board');
}

const SECONDS = 1000;
test('from the first sign-in to a run nobody started by hand', {
  timeout: 240 * SECONDS,
}, async (t) => {
  const { outside, visit } = await realFactory(t, NEWCOMER);

  const newcomer = await visit(NEWCOMER, 'accounts-newcomer');
  await sees(newcomer.page, 'Continue with Google');
  await picture(newcomer.page, '1-sign-in');
  await signIn(newcomer.page, NEWCOMER);
  await sees(newcomer.page, `${NEWCOMER} is signed in. An admin must give you a role.`);
  await picture(newcomer.page, '2-no-role');

  const admin = await visit(ADMIN, 'accounts-admin');
  await signIn(admin.page, ADMIN);
  await openPanel(admin.page, 'Access', 'admin');
  await sees(admin.page, 'Waiting for a role');
  await admin.page.getByRole('button', { name: new RegExp(NEWCOMER) }).click();
  await picture(admin.page, '3-people');
  await admin.page.locator('[data-do^="prole:"][data-do$=":owner"]').click();
  await admin.page.getByText('Waiting for a role').waitFor({ state: 'detached' });
  await picture(admin.page, '4-role-given');
  await openPanel(admin.page, 'Connectors', 'code');
  await press(admin.page, 'Create the GitHub App');
  await admin.page.getByRole('link', { name: 'Create GitHub App' }).click();
  await sees(admin.page, 'No runs yet');

  const { page } = newcomer;
  await page.reload();
  await openPanel(page, 'Connectors', 'code');
  await picture(page, '5-github-empty');
  await page.getByRole('link', { name: 'Sign in at GitHub' }).click();
  await page.getByRole('link', { name: 'Authorize' }).click();
  await openPanel(page, 'Connectors', 'code');
  await picture(page, '6-github-repos');
  await press(page, 'Connect repository');
  await page.locator('[data-do="ctest:github"]').waitFor();
  await picture(page, '7-github-connected');

  await openPanel(page, 'Connectors', 'tracker');
  await inPanel(page, 'cform').click();
  await page.getByPlaceholder('Pulse token').fill(TOKEN);
  await picture(page, '8-pulse-token');
  await press(page, 'Continue');
  await press(page, 'Choose project');
  await inPanel(page, 'cpulse').click();
  await inPanel(page, 'ctest:pulse').click();
  await page.waitForTimeout(1500);
  await picture(page, '9-pulse-connected');

  await seen(outside.pulse.looks);
  outside.pulse.assignToAna();
  await sees(page, 'Run started');
  await page.locator('[data-do="nav:live"]').first().click();
  await sees(page, 'The plan for V1-900 is ready');
  await picture(page, '10-plan-ready');

  assert.deepEqual([...newcomer.errors, ...admin.errors], []);
  assert.deepEqual(outside.unanswered, []);
  await admin.close();
  await newcomer.close();
});

test('an admin invites someone, and later switches them off', {
  timeout: 120 * SECONDS,
}, async (t) => {
  const { visit } = await realFactory(t, NEWCOMER);
  const admin = await visit(ADMIN, 'people-admin');
  await signIn(admin.page, ADMIN);
  await openPanel(admin.page, 'Access', 'admin');
  await admin.page.locator('[data-do="pinvrole:approver"]').click();
  await admin.page.locator('#invite-email').fill(NEWCOMER);
  await inPanel(admin.page, 'pinvite').click();
  const row = admin.page.getByRole('button', { name: new RegExp(NEWCOMER) });
  await row.waitFor();
  assert.match(await row.innerText(), /Approver/);

  const invited = await visit(NEWCOMER, 'people-invited');
  await signIn(invited.page, NEWCOMER);
  await sees(invited.page, 'No runs yet');

  await row.click();
  await inPanel(admin.page, 'poff').click();
  await sees(admin.page, 'Switched off');
  await sees(admin.page, `Switched off, by ${ADMIN}`);
  await picture(admin.page, '11-switched-off');

  await invited.page.reload();
  await sees(invited.page, 'Continue with Google');
  await signIn(invited.page, NEWCOMER);
  await sees(invited.page, 'An admin switched this account off.');
  await invited.page.getByRole('link', { name: 'Back to the factory' }).waitFor();
  await picture(invited.page, '12-refused');
  assert.equal(await invited.page.getByText('No runs yet').count(), 0);
  // The browser itself reports the refusals on the invited person's page, so only the admin's is clean.
  assert.deepEqual(admin.errors, []);
  await admin.close();
  await invited.close();
});
