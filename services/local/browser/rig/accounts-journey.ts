/** The clicks of each leg of the walk from the first sign-in to a finished card, with pictures. */
import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-card.ts';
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
  await press(page, 'Add repository');
  await page.getByRole('button', { name: 'Test acme/greetings' }).click();
  await sees(page, 'All offered repositories are already connected.');
  await picture(page, '7-github-connected');
  await refuseMissingBranch(page);
}

/** A branch GitHub does not have is refused, and the saved one stays. */
async function refuseMissingBranch(page: Page) {
  const branch = page.getByRole('textbox', { name: 'Parent branch' });
  await branch.fill('no-such-branch');
  await press(page, 'Save parent branch for acme/greetings');
  await sees(page, 'There is no branch no-such-branch in acme/greetings.');
  await page.reload();
  await openPanel(page, 'Connectors', 'code');
  assert.equal(await branch.inputValue(), 'main');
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
