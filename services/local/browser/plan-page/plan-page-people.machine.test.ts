/** Who may open a plan page, and what a person sees when there is nothing to open. */
import { test } from 'node:test';
import { browserFactory } from '../rig/factory.ts';

test('a person who is not signed in signs in and lands on the plan', async (t) => {
  const factory = await browserFactory(t);
  const run = await factory.planned();
  const { page } = await factory.open();
  const url = new URL(`/plan.html?run=${run.id}`, page.url()).href;
  // The stand-in for Google has no account chooser, so the test chooses the person for it.
  await page.route('**/auth/start', (route) =>
    route.fulfill({ status: 302, headers: { location: '/auth/start?as=approver@factory.local' } }),
  );
  await page.goto(url);
  await page.getByRole('link', { name: 'Sign in with Google' }).click();
  await page.waitForURL(url);
  await page.locator('#plan h2').first().waitFor();
});

test('a run that is not there says so', async (t) => {
  const factory = await browserFactory(t);
  const { page } = await factory.open('approver');
  await page.goto(new URL('/plan.html?run=nope', page.url()).href);
  await page.locator('#say').getByText('There is no such run.').waitFor();
});
