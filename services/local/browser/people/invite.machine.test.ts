/** Test: an admin invites someone, and later switches them off. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { NEWCOMER, picture, SECONDS } from '../rig/accounts-rig.ts';
import { sees } from '../rig/look.ts';
import { ADMIN, inPanel, openPanel, realFactory, signIn } from '../rig/real-factory.ts';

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
