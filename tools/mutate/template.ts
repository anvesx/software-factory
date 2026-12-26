/** Template literal scanning for the main scanner. */
import { add, type Scan } from './scan.ts';
import { templateExpr } from './template-expr.ts';

/** Read a template literal, handling ${...} expressions. */
export function readTemplate(s: Scan) {
  const start = s.p - 1;
  while (s.p < s.src.length) {
    const c = s.src[s.p];
    if (c === '\\') {
      s.p += 2;
      continue;
    }
    if (c === '`') {
      s.p++;
      add(s, 'template', start, s.p);
      return;
    }
    if (c === '$' && s.src[s.p + 1] === '{') {
      add(s, 'template', start, s.p);
      s.p += 2;
      templateExpr(s);
      return templateTail(s, start);
    }
    s.p++;
  }
  add(s, 'template', start, s.p);
}

function templateTail(s: Scan, start: number) {
  while (s.p < s.src.length) {
    const c = s.src[s.p];
    if (c === '\\') {
      s.p += 2;
      continue;
    }
    if (c === '`') {
      s.p++;
      add(s, 'template', start, s.p);
      return;
    }
    if (c === '$' && s.src[s.p + 1] === '{') {
      s.p += 2;
      templateExpr(s);
    } else {
      s.p++;
    }
  }
}
