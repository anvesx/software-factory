/** The web server sends only apps/console, so console code cannot load anything outside it. */
import { stripTypeScriptTypes } from 'node:module';
import { isExactCopy } from '../exact/exact-files.ts';
import type { SourceFile } from '../types.ts';
import { specifiersIn, targetOf } from './specifiers.ts';

const CONSOLE = 'apps/console/';

/** Only a relative path reaches a file: the browser knows no `#` alias and no package name. */
function isSent(file: string, specifier: string): boolean {
  return specifier.startsWith('.') && !!targetOf(file, specifier)?.startsWith(CONSOLE);
}

export function browserProblems(file: SourceFile): string[] {
  const { path, text } = file;
  if (!path.startsWith(CONSOLE) || /\.test\.(ts|js)$/.test(path)) return [];
  // The designed screens are plain scripts and import nothing. Their words can look like an import.
  if (isExactCopy(file)) return [];
  // Strip as the server does: `import type` disappears, `import { type A }` still loads its file.
  const sent = path.endsWith('.ts') ? stripTypeScriptTypes(text) : text;
  return specifiersIn(sent)
    .filter((specifier) => !isSent(path, specifier))
    .map(
      (specifier) => `${path} may not import ${specifier}: the browser is sent only apps/console`,
    );
}
