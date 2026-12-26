/** Template expression (${}) scanning for template literals.
 * This file is intentionally kept simple - it delegates to the main scanner. */
import type { Scan } from './scan.ts';
import { readTemplate } from './template.ts';

/** Scan a ${...} expression inside a template literal, producing tokens for the expression. */
export function templateExpr(s: Scan) {
  let d = 1;
  while (s.p < s.src.length && d > 0) {
    const c = s.src[s.p];
    if (c === undefined) continue;
    if (c === '}' && d === 1) {
      s.p++;
      return;
    }
    if (c === '{') d++;
    else if (c === '}') d--;
    else if (c === '`') {
      s.p++; // Move past backtick before calling readTemplate
      readTemplate(s);
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      s.p++;
      continue;
    }
    s.step();
  }
}
