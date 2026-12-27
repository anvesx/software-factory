/** Load the marked and DOMPurify libraries and make a safe Markdown-to-HTML function. */

import type Purify from 'dompurify';
import type * as Marked from 'marked';

export type ToHtml = (markdown: string) => string;

export async function loadLibrary(): Promise<ToHtml> {
  const markedPath: string = '/lib/marked.js';
  const purifyPath: string = '/lib/purify.js';
  const marked = (await import(markedPath)) as typeof Marked;
  const purify = (await import(purifyPath)) as { default: typeof Purify };
  return (markdown: string) => {
    const html = marked.parse(markdown, { gfm: true, async: false }) as string;
    return purify.default.sanitize(html, {
      FORBID_TAGS: ['img', 'style', 'form', 'input', 'button', 'iframe', 'svg', 'math'],
      FORBID_ATTR: ['style', 'id', 'class', 'name'],
    });
  };
}
