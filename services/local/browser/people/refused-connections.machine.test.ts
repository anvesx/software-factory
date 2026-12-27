/** When a connection is refused the page says why, and the person can simply try again. */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Page } from 'playwright-core';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { backToFactory, faults, lateConnections, toGitHub } from '../rig/connection-tries.ts';
import { press, sees } from '../rig/look.ts';
import {
  ADMIN,
  createGitHubApp,
  inPanel,
  openPanel,
  realFactory,
  signIn,
} from '../rig/real-factory.ts';

test('a refused connection gives its reason and can be tried again', {
  timeout: 240_000,
}, async (t) => {
  const { visit } = await realFactory(t, ADMIN);
  const { page, errors, close } = await visit(ADMIN, 'refused-connections');
  await signIn(page, ADMIN);
  await createGitHubApp(page);

  await cancelAtGitHub(page);
  await forgeTheAnswer(page);
  await authorize(page);
  await retryWrongToken(page);

  assert.deepEqual(faults(errors), []);
  await close();
});

async function cancelAtGitHub(page: Page) {
  await toGitHub(page);
  await page.getByRole('link', { name: 'Cancel' }).click();
  await sees(page, 'GitHub did not give access. Connect GitHub again and press Authorize.');
  await backToFactory(page);
}

async function forgeTheAnswer(page: Page) {
  await toGitHub(page);
  const link = await page.getByRole('link', { name: 'Authorize' }).getAttribute('href');
  const forged = new URL(link ?? '');
  forged.searchParams.set('state', 'made-up');
  await page.goto(forged.href);
  await sees(page, 'This visit did not start from your account. Connect GitHub again.');
  await backToFactory(page);
}

async function authorize(page: Page) {
  await toGitHub(page);
  await page.getByRole('link', { name: 'Authorize' }).click();
  await openPanel(page, 'Connectors', 'code');
  await page.getByRole('button', { name: 'Connect repository' }).first().waitFor();
}

async function retryWrongToken(page: Page) {
  const late = await lateConnections(page);
  await page.reload();
  await openPanel(page, 'Connectors', 'tracker');
  await late.answered;
  await inPanel(page, 'cform').click();
  await page.getByPlaceholder('Pulse token').fill('a-wrong-token');
  await press(page, 'Continue');
  await sees(page, 'Pulse did not accept this token');
  await page.getByPlaceholder('Pulse token').fill(TOKEN);
  await press(page, 'Continue');
  await page.getByRole('button', { name: 'Choose project' }).first().waitFor();
}
