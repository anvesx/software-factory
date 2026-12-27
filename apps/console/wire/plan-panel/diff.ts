/** Reads the text of `git diff --no-renames`: which files it touches and how many lines. */

/** One per file, whatever happened to it. The name comes twice and git quotes unusual ones. */
const HEADER = /^diff --git (?:a\/(.+) b\/\1|"a\/(.+)" "b\/\2")$/;

export function changedFiles(diff: string): string[] {
  const names = diff.split('\n').flatMap((line) => {
    const [, plain, quoted] = HEADER.exec(line) ?? [];
    return plain ?? (quoted === undefined ? [] : unquote(quoted));
  });
  // A file that became a link is printed twice: once removed, once added.
  return [...new Set(names)];
}

/** Git writes `é` as `\303\251`, its bytes in octal. A tab stays `\t`, so it can be seen. */
function unquote(name: string): string {
  return name.replace(/((?:\\[0-7]{3})+)|\\(["\\])/g, (_all, bytes?: string, mark = '') =>
    bytes === undefined ? mark : fromOctal(bytes),
  );
}

function fromOctal(bytes: string): string {
  const values = bytes.split('\\').slice(1);
  return new TextDecoder().decode(Uint8Array.from(values, (value) => Number.parseInt(value, 8)));
}

/** Added and removed lines. Those above a file's first `@@` describe the file, not its content. */
export function changedLines(diff: string): number {
  let inContent = false;
  let lines = 0;
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) inContent = false;
    else if (line.startsWith('@@')) inContent = true;
    else if (inContent && /^[+-]/.test(line)) lines += 1;
  }
  return lines;
}
