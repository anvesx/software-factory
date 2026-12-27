/** Reads "Blocked by": ids alone, or as the board writes them, `V1-001 Its title (done)`. */
const ID = '[A-Za-z][A-Za-z0-9]*-\\d+';
const NEXT = new RegExp(`(?: ?, ?(?:and )?| and )(?=${ID}(?:[ ,]|$))`);
// The closing (done) or (open) marks where a title ends, so loose words are never taken for one.
const ENTRY = new RegExp(
  `^(${ID})(?: (\\p{Lu}[^()]*))? ?(\\((?:[^()]*, ?)?(?:done|open)\\))?$`,
  'u',
);

/** The ids, or nothing at all when any part is unclear, since a lost blocker starts work early. */
export function blockersIn(value: string): string[] | undefined {
  const text = value.replace(/ ?\. ?$/, '');
  if (/^nothing$/i.test(text)) return [];
  const ids = text.split(NEXT).map((entry) => {
    const [, id, title = '', status = ''] = entry.match(ENTRY) ?? [];
    if (title && !status) return undefined;
    // A number here could be a second blocker, spelled in a way that is not an id.
    return /\p{N}/u.test(title + status) ? undefined : id;
  });
  return ids.every((id) => id !== undefined) ? ids : undefined;
}
