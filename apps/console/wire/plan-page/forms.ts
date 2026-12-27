// The comment form and the button that floats beside marked text.
import { markedText } from './document.ts';
import { byId } from './elements.ts';

export type CommentForm = {
  open(section: string, quote?: string): void;
  close(): void;
  /** What the form is about right now. */
  about(): { section: string; quote: string; text: string };
};

export function makeCommentForm(): CommentForm {
  const form = byId('comment-form', HTMLFormElement);
  const section = byId('about', HTMLElement);
  const quoted = byId('quoted', HTMLElement);
  const text = byId('comment-text', HTMLTextAreaElement);
  const close = () => {
    form.hidden = true;
    text.value = '';
  };
  byId('cancel', HTMLButtonElement).addEventListener('click', close);
  return {
    close,
    about: () => ({
      section: section.textContent ?? '',
      quote: quoted.textContent ?? '',
      text: text.value,
    }),
    open(name, quote = '') {
      section.textContent = name;
      quoted.textContent = quote;
      quoted.hidden = !quote;
      form.hidden = false;
      text.focus();
    },
  };
}

/** Offers to comment on the text a person marked, as long as `allowed` says they may. */
export function offerQuotes(form: CommentForm, allowed: () => boolean): void {
  const plan = byId('plan', HTMLElement);
  const button = byId('quote', HTMLButtonElement);
  const offer = () => {
    const marked = allowed() ? markedText(plan) : null;
    button.hidden = !marked;
    if (!marked) return;
    const left = Math.min(marked.box.left, window.innerWidth - button.offsetWidth - 16);
    const top = Math.min(marked.box.bottom + 8, window.innerHeight - button.offsetHeight - 16);
    button.style.left = `${Math.max(16, left)}px`;
    button.style.top = `${Math.max(16, top)}px`;
  };
  document.addEventListener('selectionchange', offer);
  document.addEventListener('scroll', offer, { passive: true });
  // Pressing a button would clear the marked text before the click is heard.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('click', () => {
    const marked = markedText(plan);
    if (!marked) return;
    form.open(marked.section, marked.quote);
    button.hidden = true;
  });
}
