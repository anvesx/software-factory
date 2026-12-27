/** Opens a run's plan page in a real browser, and marks text on it the way a person does. */
import type { Page } from 'playwright-core';
import type { browserFactory } from './factory.ts';

type Factory = Awaited<ReturnType<typeof browserFactory>>;

export async function openPlan(factory: Factory, id: string) {
  const { page, errors } = await factory.open('approver');
  await page.goto(new URL(`/plan.html?run=${id}`, page.url()).href);
  await page.locator('#plan h2').first().waitFor();
  return { page, errors };
}

export const markText = (page: Page, place: string) =>
  page
    .locator(place)
    .first()
    .evaluate((one) => {
      getSelection()?.selectAllChildren(one);
      one.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });
