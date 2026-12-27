/** The page a person sees when signing in or connecting GitHub is refused: why, and a way back. */
const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const STYLE = `
  body { margin: 0; min-height: 100vh; display: grid; place-content: center; gap: 20px;
    background: #05070d; color: #e8edf7; font: 16px/1.5 system-ui, sans-serif; text-align: center; }
  p { margin: 0; max-width: 46ch; }
  a { color: #9cc4ff; }`;

export function errorPage(message: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Software Factory</title><style>${STYLE}</style></head>
<body><p>${htmlEscape(message)}</p><a href="/">Back to the factory</a></body>
</html>`;
}

function htmlEscape(text: string): string {
  return text.replace(/[&<>"]/g, (letter) => ENTITIES[letter] ?? letter);
}
