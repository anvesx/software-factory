/** The clicks of each leg of the walk from the first sign-in to a finished card, with pictures. */
import type { Page } from 'playwright-core';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { finished, NEWCOMER, picture } from './accounts-rig.ts';
import { press, sees } from './look.ts';
import { ADMIN, inPanel, openPanel, signIn } from './real-factory.ts';

export async function newcomerWaitsForRole(page: Page) {
  await sees(page, 'Continue with Google');
  await picture(page, '1-sign-in');
  await signIn(page, NEWCOMER);
  await sees(page, `${NEWCOMER} is signed in. An admin must give you a role.`);
  await picture(page, '2-no-role');
}

export async function adminGivesRole(admin: Page) {
  await signIn(admin, ADMIN);
  await openPanel(admin, 'Access', 'admin');
  await sees(admin, 'Waiting for a role');
  await admin.getByRole('button', { name: new RegExp(NEWCOMER) }).click();
  await picture(admin, '3-people');
  await admin.locator('[data-do^="prole:"][data-do$=":owner"]').click();
  await admin.getByText('Waiting for a role').waitFor({ state: 'detached' });
  await picture(admin, '4-role-given');
}

export async function connectGitHubRepo(page: Page) {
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
}

export async function connectPulseBoard(page: Page) {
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
}

export async function approveToMerge(admin: Page, card: Record<string, unknown>) {
  await admin.reload();
  await press(admin, 'Approve the plan');
  await sees(admin, 'Approve the merge');
  await picture(admin, '11-merge-ready');
  await press(admin, 'Approve the merge');
  await sees(admin, /merged/i);
  await finished(card);
  await picture(admin, '12-merged');
}
