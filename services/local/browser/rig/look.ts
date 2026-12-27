/** What a person sees and clicks, in the words on the page. */
import type { Page } from 'playwright-core';

const SLOW = { timeout: 90_000 };

export const press = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).first().click();

/** Waits for words on the page. Building and testing a change for real can take a minute. */
export const sees = (page: Page, words: string | RegExp) =>
  page.getByText(words).first().waitFor(SLOW);

export const everything = (page: Page) => page.locator('body').innerText();

/** Whether a sentence reads as one: its words stay inline, not split into columns of their own. */
export const flows = (page: Page, place: string) =>
  page
    .locator(place)
    .first()
    .evaluate((line) => getComputedStyle(line).display === 'block');

/** Names, tickets and repositories that exist only in the design's demo data. */
export const DEMO = new RegExp(
  [
    'Nandini|Kofi|Lena Fischer|Arjun|Sofia Marin|Dae-jung|Amara|Luis Ortega|Hana Sato|Priya',
    'Tom Becker|Zoe Laurent|Imani|Mateo|Yuki|Jonas Weber|Aiko|Ines Castillo|Rohan',
    'FAC-\\d+|AR-3\\d|atlas-web|identity-api|billing-worker|infra-config|acme',
  ].join('|'),
  'i',
);
