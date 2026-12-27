/** Test: from the first sign-in to a finished card, with a run nobody started by hand. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { finished, NEWCOMER, picture, SECONDS, seen } from '../rig/accounts-rig.ts';
import { press, sees } from '../rig/look.ts';
import { ADMIN, inPanel, openPanel, realFactory, signIn } from '../rig/real-factory.ts';

test('from the first sign-in to a finished card, with a run nobody started by hand', {
  timeout: 420 * SECONDS,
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

  // The newcomer owns the card, so somebody else must approve.
  await admin.page.reload();
  await press(admin.page, 'Approve the plan');
  await sees(admin.page, 'Approve the merge');
  await picture(admin.page, '11-merge-ready');
  await press(admin.page, 'Approve the merge');
  await sees(admin.page, /merged/i);
  await finished(outside.pulse.item);
  await picture(admin.page, '12-merged');

  assert.deepEqual([...newcomer.errors, ...admin.errors], []);
  assert.deepEqual(outside.unanswered, []);
  await admin.close();
  await newcomer.close();
});
