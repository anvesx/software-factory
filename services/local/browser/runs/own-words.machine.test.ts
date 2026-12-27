/** The rules that correct the demo's words must leave people's own words alone. */
import { test } from 'node:test';
import { browserFactory } from '../rig/factory.ts';
import { press, sees } from '../rig/look.ts';

test('a ticket that uses the same words as the demo is shown as written', async (t) => {
  const title = 'Wait 7 days, 6 steps, 3 files, about $4.10, low risk. in GitHub';
  const factory = await browserFactory(t);
  const { page, close } = await factory.open('owner');
  await page.route('**/api/tickets', async (route) => {
    const tickets = (await (await route.fetch()).json()) as object[];
    await route.fulfill({ json: tickets.map((one) => ({ ...one, title })) });
  });
  await sees(page, title);
  await press(page, /^Start V1-900/);
  await page.unrouteAll({ behavior: 'wait' });
  await close();
});
