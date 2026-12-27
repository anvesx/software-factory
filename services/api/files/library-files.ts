/** The two libraries the plan page uses, named one by one. No other package can be fetched. */
import { fileURLToPath } from 'node:url';

export const LIBRARY_FILES: ReadonlyMap<string, string> = new Map([
  ['/lib/marked.js', inPackages('marked/lib/marked.esm.js')],
  ['/lib/purify.js', inPackages('dompurify/dist/purify.es.mjs')],
]);

function inPackages(name: string): string {
  return fileURLToPath(new URL(`../../../node_modules/${name}`, import.meta.url));
}
