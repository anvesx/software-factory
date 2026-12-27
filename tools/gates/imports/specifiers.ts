/** Finds what a source file imports, and which repo path each import points at. */
import path from 'node:path';

const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

export function specifiersIn(text: string): string[] {
  return [...text.matchAll(IMPORT)].map((match) => match[1] ?? '');
}

/** Null for a package or a built-in module, which is not a path in the repo. */
export function targetOf(file: string, specifier: string): string | null {
  if (specifier.startsWith('#')) return specifier.slice(1);
  if (specifier.startsWith('.')) return path.posix.join(path.posix.dirname(file), specifier);
  return null;
}
