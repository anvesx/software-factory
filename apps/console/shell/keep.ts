// Replaces part of the page without losing where the person was: focus, scroll and typed text.

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const fieldsIn = (root: Element) => [
  ...root.querySelectorAll<Field>('input[id], textarea[id], select[id]'),
];

const changed = (field: Field) =>
  field instanceof HTMLSelectElement
    ? field.selectedOptions[0]?.defaultSelected === false
    : field.value !== field.defaultValue;

/** The same element after a redraw: by id, else by what its click would send. */
function selector({ id, dataset }: HTMLElement): string | null {
  if (id) return `#${CSS.escape(id)}`;
  if (!dataset.do) return null;
  const parts = Object.entries(dataset).filter(([name]) => name !== 'busy');
  return parts.map(([name, value]) => `[data-${name}="${CSS.escape(value ?? '')}"]`).join('');
}

/** Scrolled boxes, named by tag and class and their place among the likes. */
function boxes(root: Element) {
  const seen = new Map<string, number>();
  return [...root.querySelectorAll('*')].map((box) => {
    const like = `${box.tagName}.${box.getAttribute('class') ?? ''}`;
    const nth = seen.get(like) ?? 0;
    seen.set(like, nth + 1);
    return [`${like}#${nth}`, box] as const;
  });
}

/** `subject` names what the region is about: text typed about one run never moves to another. */
export function put(region: HTMLElement, html: string, subject = ''): void {
  if (region.dataset.html === html) return;
  const same = region.dataset.subject === subject;
  const typed = same ? fieldsIn(region).filter(changed) : [];
  const values = typed.map((field) => [field.id, field.value] as const);
  const scrolled = new Map(
    boxes(region)
      .filter(([, box]) => box.scrollTop || box.scrollLeft)
      .map(([name, box]) => [name, [box.scrollLeft, box.scrollTop] as const]),
  );
  const active = document.activeElement;
  const held = active instanceof HTMLElement && region.contains(active) ? active : null;
  const where = held && selector(held);
  const caret = held instanceof HTMLTextAreaElement || held instanceof HTMLInputElement;
  const range = caret ? ([held.selectionStart, held.selectionEnd] as const) : null;

  region.innerHTML = html;
  region.dataset.html = html;
  region.dataset.subject = subject;

  for (const [id, value] of values) {
    const field = fieldsIn(region).find((candidate) => candidate.id === id);
    if (field) field.value = value;
  }
  for (const [name, box] of boxes(region)) {
    const [left, top] = scrolled.get(name) ?? [];
    if (left !== undefined && top !== undefined) box.scrollTo(left, top);
  }
  const again = where ? region.querySelector<HTMLElement>(where) : null;
  again?.focus({ preventScroll: true });
  if (
    same &&
    range &&
    (again instanceof HTMLTextAreaElement || again instanceof HTMLInputElement)
  ) {
    // Some kinds of input, such as email, have no caret to set.
    if (range[0] !== null) again.setSelectionRange(range[0], range[1]);
  }
}
