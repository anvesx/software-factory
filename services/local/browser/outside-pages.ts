/** Google's and GitHub's own pages, as a person's browser would meet them. Each offers one thing to press. */
import type { Page, Route } from 'playwright-core';
import { continueAs } from '../stand-ins/google.ts';

type Link = { site: 'Google' | 'GitHub'; to: URL; words: string };

const showLink = (route: Route, { site, to, words }: Link) =>
  route.fulfill({
    contentType: 'text/html',
    body: `<h1>${site} (stand-in)</h1><a href="${to.href.replaceAll('&', '&amp;')}">${words}</a>`,
  });

/**
 * Playwright cannot answer for a site that a redirect leads to, so the redirect itself is answered:
 * the factory's reply is read, its cookie is kept, and the page it points at is shown.
 */
export async function outsidePages(page: Page, email: string): Promise<void> {
  await page.route('**/auth/start', async (route) => {
    const to = continueAs(email, await sentTo(route, 'accounts.google.com'));
    await showLink(route, { site: 'Google', to, words: `Continue as ${email}` });
  });
  await page.route('**/api/connections/github/start', async (route) => {
    const asked = await sentTo(route, 'github.com');
    const to = answer(asked.searchParams.get('redirect_uri') ?? '', 'signed-in', asked);
    await showLink(route, { site: 'GitHub', to, words: 'Authorize' });
  });
  await page.route('https://github.com/settings/apps/new**', async (route) => {
    const sent = new URLSearchParams(route.request().postData() ?? '');
    const { redirect_url } = JSON.parse(sent.get('manifest') ?? '{}');
    const to = answer(redirect_url, 'made', new URL(route.request().url()));
    await showLink(route, { site: 'GitHub', to, words: 'Create GitHub App' });
  });
}

async function sentTo(route: Route, host: string): Promise<URL> {
  const reply = await route.fetch({ maxRedirects: 0 });
  const place = new URL(reply.headers().location ?? '', route.request().url());
  if (place.host !== host) throw new Error(`Expected to be sent to ${host}, not ${place.host}`);
  return place;
}

function answer(address: string, code: string, asked: URL): URL {
  const to = new URL(address);
  to.searchParams.set('code', code);
  to.searchParams.set('state', asked.searchParams.get('state') ?? '');
  return to;
}
