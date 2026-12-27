/** Reads which files a piece of code imports, as repository paths without their endings. */
import { posix } from 'node:path';

const SCRIPT = /\b(?:from|import|require)\s*\(?\s*['"]([^'"\n]+)['"]/g;
const PYTHON_FROM = /^[ \t]*from[ \t]+(\.*)([\w.]*)[ \t]+import[ \t]+(\([^)]*\)|[^\n#]+)/gm;
const PYTHON_IMPORT = /^[ \t]*import[ \t]+([\w., \t]+)$/gm;

/** 'src/lib/index.ts' and 'src/lib' are the same thing to an import. */
export function moduleName(path: string): string {
  return path.replace(/\.(d\.ts|\w+)$/, '').replace(/\/(index|__init__)$/, '');
}

/** True when `code`, kept at `file`, imports the file at `target`. */
export function importsFile(file: string, code: string, target: string): boolean {
  const wanted = moduleName(target);
  const named = file.endsWith('.py') ? pythonNames(file, code) : scriptNames(file, code);
  return named.some((name) => {
    if (name.path === wanted) return true;
    return !name.exact && name.path.includes('/') && wanted.endsWith(`/${name.path}`);
  });
}

type Named = { path: string; exact: boolean };

function scriptNames(file: string, code: string): Named[] {
  return [...code.matchAll(SCRIPT)].map(([, spec = '']) => {
    if (spec.startsWith('.')) return beside(file, moduleName(spec));
    // '#packages/x.ts' and '@/x.ts' are short names for a path in the repository.
    return { path: moduleName(spec.replace(/^[#@~]?\/?/, '')), exact: false };
  });
}

function pythonNames(file: string, code: string): Named[] {
  const names: Named[] = [];
  const add = (path: string) => names.push({ path, exact: false }, beside(file, path));
  for (const [, dots = '', name = '', list = ''] of code.matchAll(PYTHON_FROM)) {
    const from = name.replaceAll('.', '/');
    const parts = list.split(/[(),\s]+/).filter(Boolean);
    const paths = [from, ...parts.map((part) => posix.join(from, part))];
    if (dots)
      names.push(...paths.map((path) => beside(file, '../'.repeat(dots.length - 1) + path)));
    else paths.forEach(add);
  }
  for (const [, list = ''] of code.matchAll(PYTHON_IMPORT)) {
    for (const part of list.split(','))
      add((part.trim().split(/\s/)[0] ?? '').replaceAll('.', '/'));
  }
  return names;
}

function beside(file: string, path: string): Named {
  const joined = posix.join(posix.dirname(file), path);
  return { path: moduleName(joined.replace(/\/$/, '')), exact: true };
}
