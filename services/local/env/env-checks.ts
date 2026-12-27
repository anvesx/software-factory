/** The rules that the settings file must pass before the factory uses it. */
import { stat } from 'node:fs/promises';

/** The settings file is missing, readable by others, or incomplete. Its message never holds a value. */
export class BadFactoryEnv extends Error {
  override name = 'BadFactoryEnv';
}

export async function refuseUnsafeFile(file: string): Promise<void> {
  const found = await stat(file).catch(() => null);
  if (!found) throw new BadFactoryEnv(`There is no ${file}. Copy .env.example there, fill it in.`);
  const othersMayRead = (found.mode & 0o077) !== 0;
  if (othersMayRead) {
    throw new BadFactoryEnv(`Other people can read ${file}. Run: chmod 600 ${file}`);
  }
}

export function plainAddress(text: string): string {
  const url = URL.parse(text.trim());
  const isPlain = url?.protocol === 'https:' && !url.username && !url.password && !url.search;
  if (!isPlain) {
    throw new BadFactoryEnv('PULSE_URLS must hold plain addresses that start with https://');
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
}

const MODEL_SETTINGS = ['GEMINI_FLASH_MODEL', 'GEMINI_PRO_MODEL', 'GEMINI_CHECK_MODEL'];

/** One model may not check its own work, so the three settings must name three models. */
export function refuseSameModel(read: (name: string) => string): void {
  for (const name of MODEL_SETTINGS) {
    const earlier = MODEL_SETTINGS.slice(0, MODEL_SETTINGS.indexOf(name));
    const twin = earlier.find((other) => read(other) === read(name));
    if (twin) {
      throw new BadFactoryEnv(`${twin} and ${name} name the same model. Use a different one.`);
    }
  }
}

/** Validate the daily Gemini limit in US dollars and return micros. */
const DAILY_LIMIT_REGEX = /^\d{1,6}(\.\d{1,2})?$/;

export function validateDailyLimit(text: string): number {
  if (!DAILY_LIMIT_REGEX.test(text)) {
    throw new BadFactoryEnv(
      'GEMINI_DAILY_LIMIT_USD must be a number like 10 or 2.50 (max 6 digits, 2 decimals).',
    );
  }
  return Math.round(Number(text) * 1_000_000);
}
