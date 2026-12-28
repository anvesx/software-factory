/** Shared setup for the Pulse form tests: a panel with a token typed in and sent. */
import { settled } from '../../../fake-wire.ts';
import { connectPage } from '../../shared/fixtures.ts';

export const TOKEN = 'secret-token';

export async function withToken(page = connectPage()) {
  page.press('connections');
  await settled();
  page.press('cform');
  page.boxes['pulse-token'] = { value: ` ${TOKEN} ` };
  page.press('cprojects');
  await settled();
  return page;
}
