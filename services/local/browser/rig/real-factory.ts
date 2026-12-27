/** The real factory in a real browser, and the first clicks every accounts test starts with. */
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { Page } from 'playwright-core';
import { up } from '../../server/up.ts';
import { GEMINI_TOKEN } from '../../stand-ins/gemini.ts';
import { internet } from '../../stand-ins/internet.ts';
import { testFactory } from '../../test-rig/test-factory.ts';
import { openBrowser, person } from './browser.ts';
import { press, sees } from './look.ts';
import { outsidePages } from './outside-pages.ts';

/** The real Python with Google's agent kit, because here the agents really run. */
const PYTHON = path.resolve(import.meta.dirname, '../../../../.venv-antigravity/bin/python');

export const ADMIN = 'admin@factory.local';

/** The factory exactly as `pnpm factory up` builds it, with only the internet replaced. */
export async function realFactory(t: TestContext, boardEmail: string) {
  const made = await testFactory();
  const outside = internet(made.remotePath, boardEmail);
  const settings = { ...made.settings, python: PYTHON };
  const running = await up(settings, {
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

export async function signIn(page: Page, email: string) {
  await press(page, /Continue with Google/);
  await page.getByRole('link', { name: `Continue as ${email}` }).click();
}

/** A button of the open panel. The screen behind it can have one with the same words. */
export const inPanel = (page: Page, action: string) =>
  page.locator(`[data-do^="${action}"]`).first();

/** The admin makes the factory's GitHub App, which every person's sign-in to GitHub needs. */
export async function createGitHubApp(admin: Page) {
  await openPanel(admin, 'Connectors', 'code');
  await press(admin, 'Create the GitHub App');
  await admin.getByRole('link', { name: 'Create GitHub App' }).click();
  await sees(admin, 'No runs yet');
}

/** Opens a screen from the menu, then one box on it. */
export async function openPanel(page: Page, screen: 'Access' | 'Connectors', box: string) {
  await page.getByRole('button', { name: screen, exact: true }).first().click();
  await page.locator(`[data-do="tile:${box}"]`).first().click();
}
