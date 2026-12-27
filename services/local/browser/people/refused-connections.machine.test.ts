/** When a connection is refused the page says why, and the person can simply try again. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Page, Route } from 'playwright-core';
import { TOKEN } from '#connectors/ticket-source/pulse/fake-pulse.ts';
import { press, sees } from '../rig/look.ts';
import { ADMIN, inPanel, openPanel, realFactory, signIn } from '../rig/real-factory.ts';

async function toGitHub(page: Page) {
  await openPanel(page, 'Connectors', 'code');
  await page.getByRole('link', { name: 'Sign in at GitHub' }).click();
}

const backToFactory = (page: Page) =>
  page.getByRole('link', { name: 'Back to the factory' }).click();

/** The next answer about the connections comes after the person has opened a panel. */
async function lateConnections(page: Page) {
  const answered = Promise.withResolvers<void>();
  const answerLate = async (route: Route) => {
    await sleep(3000);
    await route.fulfill({ response: await route.fetch() });
    answered.resolve();
  };
  await page.route('**/api/connections', answerLate, { times: 1 });
  return answered.promise;
}

/** The browser itself logs every refused request; anything else is a fault of the page. */
const faults = (errors: string[]) =>
  errors.filter((error) => !error.startsWith('Failed to load resource'));

test('a refused connection gives its reason and can be tried again', {
  timeout: 240_000,
}, async (t) => {
  const { visit } = await realFactory(t, ADMIN);
  const { page, errors, close } = await visit(ADMIN, 'refused-connections');
  await signIn(page, ADMIN);

  await openPanel(page, 'Connectors', 'code');
  await press(page, 'Create the GitHub App');
  await page.getByRole('link', { name: 'Create GitHub App' }).click();
  await sees(page, 'No runs yet');

  await toGitHub(page);
  await page.getByRole('link', { name: 'Cancel' }).click();
  await sees(page, 'GitHub did not give access. Connect GitHub again and press Authorize.');
  await backToFactory(page);

  await toGitHub(page);
  const link = await page.getByRole('link', { name: 'Authorize' }).getAttribute('href');
  const forged = new URL(link ?? '');
  forged.searchParams.set('state', 'made-up');
  await page.goto(forged.href);
  await sees(page, 'This visit did not start from your account. Connect GitHub again.');
  await backToFactory(page);

  await toGitHub(page);
  await page.getByRole('link', { name: 'Authorize' }).click();
  await openPanel(page, 'Connectors', 'code');
  await page.getByRole('button', { name: 'Connect repository' }).first().waitFor();

  const late = lateConnections(page);
  await page.reload();
  await openPanel(page, 'Connectors', 'tracker');
  await late;
  await inPanel(page, 'cform').click();
  await page.getByPlaceholder('Pulse token').fill('a-wrong-token');
  await press(page, 'Continue');
  await sees(page, 'Pulse did not accept this token');
  await page.getByPlaceholder('Pulse token').fill(TOKEN);
  await press(page, 'Continue');
  await page.getByRole('button', { name: 'Choose project' }).first().waitFor();

  assert.deepEqual(faults(errors), []);
  await close();
});
