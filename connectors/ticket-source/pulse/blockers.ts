/** Reads "Blocked by": ids alone, or as the board writes them, `V1-001 Its title (done)`. */
const ID = '[A-Za-z][A-Za-z0-9]*-\\d+';
const NEXT = new RegExp(`(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(?=${ID}(?:[\\s,]|$))`);
// The closing (done) or (open) marks where a title ends, so loose words are never taken for one.
const ENTRY = new RegExp(`^(${ID})(?:\\s+([^()]*)\\((?:[^()]*,\\s*)?(?:done|open)\\))?$`);
const ANY_ID = new RegExp(`\\b${ID}\\b`);

/** The ids, or nothing at all when any part is unclear, since a lost blocker starts work early. */
export function blockersIn(value: string): string[] | undefined {
  const text = value.replace(/\s*\.\s*$/, '');
  if (/^nothing$/i.test(text)) return [];
  const ids = text.split(NEXT).map((entry) => {
    const [, id, title = ''] = entry.match(ENTRY) ?? [];
    return ANY_ID.test(title) ? undefined : id;
  });
  return ids.every((id) => id !== undefined) ? ids : undefined;
}
