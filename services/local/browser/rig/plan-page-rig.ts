/** Opens a run's plan page in a real browser, and marks text on it the way a person does. */
import assert from 'node:assert/strict';
import type { Page } from 'playwright-core';
import type { browserFactory } from './factory.ts';

type Factory = Awaited<ReturnType<typeof browserFactory>>;

/** With a `film` name the visit can be recorded, see `person`. */
export async function openPlan(factory: Factory, id: string, film?: string) {
  const { page, errors, close } = await factory.open('approver', film);
  await page.goto(new URL(`/plan.html?run=${id}`, page.url()).href);
  await page.locator('#plan h2').first().waitFor();
  /** Ends the visit, and insists the page had nothing to complain about. */
  const leave = async () => {
    await close();
    assert.deepEqual(errors, []);
  };
  return { page, errors, leave };
}

export const markText = (page: Page, place: string) =>
  page
    .locator(place)
    .first()
    .evaluate((one) => {
      getSelection()?.selectAllChildren(one);
      one.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });
