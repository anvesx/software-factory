/** Test: from the first sign-in to a finished card, with a run nobody started by hand. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminGivesRole,
  approveToMerge,
  connectGitHubRepo,
  connectPulseBoard,
  newcomerWaitsForRole,
} from '../rig/accounts-journey.ts';
import { NEWCOMER, picture, planOnCard, SECONDS, seen } from '../rig/accounts-rig.ts';
import { sees } from '../rig/look.ts';
import { ADMIN, createGitHubApp, realFactory } from '../rig/real-factory.ts';

test('from the first sign-in to a finished card, with a run nobody started by hand', {
  timeout: 420 * SECONDS,
}, async (t) => {
  const { outside, visit } = await realFactory(t, NEWCOMER);

  const newcomer = await visit(NEWCOMER, 'accounts-newcomer');
  await newcomerWaitsForRole(newcomer.page);
  const admin = await visit(ADMIN, 'accounts-admin');
  await adminGivesRole(admin.page);
  await createGitHubApp(admin.page);

  const { page } = newcomer;
  await connectGitHubRepo(page);
  await connectPulseBoard(page);

  await seen(outside.pulse.looks);
  outside.pulse.assignToAna();
  await sees(page, 'Run started');
  await page.locator('[data-do="nav:live"]').first().click();
  await sees(page, 'The plan for V1-900 is ready');
  await picture(page, '10-plan-ready');
  await planOnCard(outside.pulse.files, /greet\.mjs/);

  // The newcomer owns the card, so somebody else must approve.
  await approveToMerge(admin.page, outside.pulse.item);

  // The browser itself reports the missing parent branch, which the journey tried on purpose.
  const [refusedBranch, ...others] = newcomer.errors;
  assert.match(refusedBranch ?? '', /status of 400 .*\/api\/connections\/github\/branch$/);
  assert.deepEqual([...others, ...admin.errors], []);
  assert.deepEqual(outside.unanswered, []);
  await admin.close();
  await newcomer.close();
});
