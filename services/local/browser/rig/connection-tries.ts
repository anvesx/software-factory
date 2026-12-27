/** The small moves of trying a connection, being refused, and going back to try again. */
import { setTimeout as sleep } from 'node:timers/promises';
import type { Page, Route } from 'playwright-core';
import { openPanel } from './real-factory.ts';

export async function toGitHub(page: Page) {
  await openPanel(page, 'Connectors', 'code');
  await page.getByRole('link', { name: 'Sign in at GitHub' }).click();
}

export function backToFactory(page: Page) {
  return page.getByRole('link', { name: 'Back to the factory' }).click();
}

/** The next answer about the connections comes after the person has opened a panel. */
export async function lateConnections(page: Page) {
  const answered = Promise.withResolvers<void>();
  const answerLate = async (route: Route) => {
    await sleep(3000);
    await route.fulfill({ response: await route.fetch() });
    answered.resolve();
  };
  await page.route('**/api/connections', answerLate, { times: 1 });
  // Wrapped, so the caller can reload the page before it waits for the answer.
  return { answered: answered.promise };
}

/** The browser itself logs every refused request; anything else is a fault of the page. */
export function faults(errors: string[]) {
  return errors.filter((error) => !error.startsWith('Failed to load resource'));
}
