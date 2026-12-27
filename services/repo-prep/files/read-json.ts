/** Reads a JSON file of a connected repo, and names the file when it cannot be used. */
import { RepoNotReady } from '../not-ready.ts';

export function readJson(file: string, text: string | null | undefined): Record<string, unknown> {
  if (text === null || text === undefined) throw new RepoNotReady(`${file} is missing`);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new RepoNotReady(`${file} is not valid JSON`);
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new RepoNotReady(`${file} is not an object`);
  }
  return { ...value };
}
