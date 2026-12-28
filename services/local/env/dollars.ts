/** Amounts in the settings file: written in US dollars, counted in millionths of one. */
import { BadFactoryEnv } from './env-checks.ts';

const DOLLARS = /^\d{1,6}(\.\d{1,2})?$/;

/** Null when the setting is blank. The caller decides what that means. */
export function microsFrom(read: (name: string) => string, name: string): number | null {
  const written = read(name);
  if (written === '') return null;
  if (!DOLLARS.test(written)) {
    throw new BadFactoryEnv(
      `${name} must be a number like 1000 or 2.50 (max 6 digits, 2 decimals).`,
    );
  }
  return Math.round(Number(written) * 1_000_000);
}
