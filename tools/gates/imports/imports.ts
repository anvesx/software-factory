/** Keeps folders independent: each top folder may import only from the folders listed for it. */

import type { GateReport, SourceFile } from '../types.ts';
import { browserProblems } from './browser-imports.ts';
import { specifiersIn, targetOf } from './specifiers.ts';

const MAY_IMPORT: Record<string, readonly string[]> = {
  contracts: [],
  packages: ['contracts', 'packages'],
  connectors: ['contracts', 'packages'],
  steps: ['contracts', 'packages'],
  features: ['contracts', 'packages'],
};

/** These folders are split into units that must not import each other. */
const UNIT_DEPTH: Record<string, number> = { packages: 2, connectors: 3, steps: 2, features: 2 };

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

function folderProblems({ path, text }: SourceFile): string[] {
  return specifiersIn(text)
    .map((specifier) => targetOf(path, specifier))
    .filter((target) => target !== null && !isAllowed(path, target))
    .map((target) => `${path} may not import ${target}`);
}

export function checkImports(files: SourceFile[]): GateReport {
  const code = files.filter((file) => /\.(ts|js)$/.test(file.path));
  const problems = code.flatMap((file) => [...folderProblems(file), ...browserProblems(file)]);
  return { name: 'imports', checked: code.length, problems };
}
