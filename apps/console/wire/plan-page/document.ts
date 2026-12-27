/** Draw the plan in the page and find what text a person has marked. */
export function drawPlan(
  place: HTMLElement,
  html: string,
  about: ((section: string) => void) | null,
): void {
  place.innerHTML = html;
  const h2s = place.querySelectorAll('h2');
  for (const h2 of h2s) {
    const part = document.createElement('div');
    part.className = 'part';
    h2.before(part);
    part.append(h2);
    if (about) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = 'Comment';
      btn.setAttribute('aria-label', `Comment on ${h2.textContent}`);
      btn.addEventListener('click', () => about(h2.textContent ?? ''));
      part.append(btn);
    }
  }
}

export function markedText(
  place: HTMLElement,
): { section: string; quote: string; box: DOMRect } | null {
  const sel = getSelection();
  if (!sel || sel.isCollapsed) return null;
  const text = sel.toString().trim();
  if (!text) return null;
  const range = sel.getRangeAt(0);
  if (!place.contains(range.startContainer) || !place.contains(range.endContainer)) return null;
  const section = sectionOf(place, range.startContainer);
  return { section, quote: text, box: range.getBoundingClientRect() };
}

/** The last heading before the marked text. */
function sectionOf(place: HTMLElement, start: Node): string {
  let section = 'The plan';
  const walker = document.createTreeWalker(place, NodeFilter.SHOW_ELEMENT);
  let node: Node | null = walker.currentNode;
  while (node) {
    if (node instanceof HTMLElement && node.tagName === 'H2') {
      if (node.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING) {
        section = node.textContent ?? section;
      }
    }
    node = walker.nextNode();
  }
  return section;
}
