/** A real browser for the end-to-end tests, one signed-in person at a time. */
import { readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { chromium } from 'playwright-core';

const SIZE = { width: 1440, height: 900 };

/** Films are for people to watch, so everything on them happens at a pace a person can follow. */
const PACE_MS = process.env.FACTORY_FILMS ? 400 : 0;

/** Only this machine can be reached, so no test ever talks to the real Google or GitHub. */
const STAY_HOME = '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1';

export function openBrowser() {
  return chromium.launch({ executablePath: installed(), slowMo: PACE_MS, args: [STAY_HOME] });
}

/** The newest browser already on this machine. The tests never download one. */
function installed(): string {
  const chosen = process.env.FACTORY_CHROMIUM;
  if (chosen) return chosen;
  const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
  const newest = readdirSync(cache)
    .filter((name) => name.startsWith('chromium_headless_shell-'))
    .sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]))
    .at(-1);
  if (!newest) throw new Error('No browser found. Set FACTORY_CHROMIUM to the path of one.');
  const folder = path.join(cache, newest);
  const inside = readdirSync(folder, { recursive: true, encoding: 'utf8' });
  const program = inside.find((name) =>
    /^(chrome-headless-shell|headless_shell)$/.test(path.basename(name)),
  );
  if (!program) throw new Error(`${folder} holds no browser`);
  return path.join(folder, program);
}

type Person = { page: Page; errors: string[]; close(): Promise<void> };
type Who = { email?: string; film?: string };

/**
 * Opens the console in a fresh profile, signed in when an email is given. `errors` holds everything
 * the page complained about, so a test can insist there was nothing. With FACTORY_FILMS set to a
 * folder, a person with a `film` name is recorded there.
 */
export async function person(browser: Browser, origin: string, { email, film }: Who = {}) {
  const films = film && process.env.FACTORY_FILMS;
  const context = await browser.newContext({
    viewport: SIZE,
    colorScheme: 'dark',
    ...(films && { recordVideo: { dir: films, size: SIZE } }),
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on(
    'console',
    (line) => line.type() === 'error' && errors.push(`${line.text()} ${line.location().url}`),
  );
  await page.goto(email ? `${origin}/auth/start?as=${encodeURIComponent(email)}` : origin);
  const close = async () => {
    if (films) await page.waitForTimeout(PACE_MS * 4);
    await context.close();
    if (films) await page.video()?.saveAs(path.join(films, `${film}.webm`));
    await page.video()?.delete();
  };
  return { page, errors, close } satisfies Person;
}
