/** Lists every small break of the named files. */
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, normalize } from 'node:path';
import { CannotRun } from './options.ts';
import { type Place, placesIn } from './places.ts';
import { repoFiles } from './repo-files.ts';

export interface Break {
  file: string;
  place: Place;
  brokenSource: string;
}

export function breaksIn(root: string, files: string[]): Break[] {
  const known = new Set(repoFiles(root));
  const unknown = files.find((file) => !known.has(normalize(file)));
  if (unknown !== undefined) throw new CannotRun(`${unknown} is not a file of this repo.`);
  const breaks = files.flatMap((file) => breaksOf(root, normalize(file)));
  if (breaks.length === 0) throw new CannotRun('There is nothing to break in these files.');
  return breaks;
}

function breaksOf(root: string, file: string): Break[] {
  const source = readFileSync(join(root, file), 'utf8');
  return placesIn(source)
    .map((place) => ({ file, place, brokenSource: breakAt(source, place) }))
    .filter(({ brokenSource }) => stillParses(brokenSource));
}

function breakAt(source: string, { start, end, after }: Place): string {
  return source.slice(0, start) + after + source.slice(end);
}

/** A break that does not even parse would be noticed by any test, so it proves nothing. */
function stillParses(source: string): boolean {
  try {
    stripTypeScriptTypes(source);
    return true;
  } catch {
    return false;
  }
}
