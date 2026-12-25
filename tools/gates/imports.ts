/** Keeps folders independent: each top folder may import only from the folders listed for it. */
import path from 'node:path';
import type { GateReport, SourceFile } from './types.ts';

const MAY_IMPORT: Record<string, readonly string[]> = {
  contracts: [],
  packages: ['contracts', 'packages'],
  connectors: ['contracts', 'packages'],
  steps: ['contracts', 'packages'],
  features: ['contracts', 'packages'],
};

/** These folders are split into units that must not import each other. */
const UNIT_DEPTH: Record<string, number> = { packages: 2, connectors: 3, steps: 2, features: 2 };

const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

function targetOf(file: string, specifier: string): string | null {
  if (specifier.startsWith('#')) return specifier.slice(1);
  if (specifier.startsWith('.')) return path.posix.join(path.posix.dirname(file), specifier);
  return null;
}

function unitOf(file: string): string {
  const parts = file.split('/');
  return parts.slice(0, UNIT_DEPTH[parts[0] ?? ''] ?? 1).join('/');
}

function isAllowed(file: string, target: string): boolean {
  const from = file.split('/')[0] ?? '';
  const allowed = MAY_IMPORT[from];
  if (!allowed) return true;
  return unitOf(file) === unitOf(target) || allowed.includes(target.split('/')[0] ?? '');
}

export function checkImports(files: SourceFile[]): GateReport {
  const code = files.filter((file) => /\.(ts|js)$/.test(file.path));
  const problems = code.flatMap((file) =>
    [...file.text.matchAll(IMPORT)]
      .map((match) => targetOf(file.path, match[1] ?? ''))
      .filter((target) => target !== null && !isAllowed(file.path, target))
      .map((target) => `${file.path} may not import ${target}`),
  );
  return { name: 'imports', checked: code.length, problems };
}
