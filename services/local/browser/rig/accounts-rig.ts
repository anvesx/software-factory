/** Pictures and waits for the browser walks through sign-in, roles and connections. */
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Page } from 'playwright-core';

export const NEWCOMER = 'newcomer@factory.local';
export const SECONDS = 1000;

export async function picture(page: Page, name: string) {
  const folder = process.env.FACTORY_PICTURES;
  if (!folder) return;
  await sleep(2500);
  await page.screenshot({ path: `${folder}/${name}.png` });
}

/** Cards assigned before the first look count as old, so the new one must come after it. */
export async function seen(looks: () => number) {
  for (let i = 0; i < 60 && looks() === 0; i++) await sleep(500);
  assert.ok(looks() > 0, 'the watcher never read the board');
}

/** The factory puts the plan on the card on its next look, so approving at once could beat it. */
export async function planOnCard(files: string[], says: RegExp) {
  for (let i = 0; i < 60 && files.length === 0; i++) await sleep(500);
  assert.match(files[0] ?? '', says, 'the plan is on the card');
}

/** The card itself must say so on the board, not only the page. */
export async function finished(card: Record<string, unknown>) {
  for (let i = 0; i < 60 && card.status !== 'COMPLETED'; i++) await sleep(500);
  assert.equal(card.status, 'COMPLETED');
}
