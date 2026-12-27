// Connects the page's buttons and forms to what the server is asked to do.
import type { Body } from '../accounts/api.ts';
import { byId } from './elements.ts';
import type { CommentForm } from './forms.ts';

/** Sends one press and says whether the server took it. */
export type Send = (
  button: HTMLButtonElement,
  path: string,
  body: (planHash: string) => Body,
) => Promise<boolean>;

const submitButton = (form: HTMLFormElement): HTMLButtonElement => {
  const button = form.querySelector('button[type="submit"]');
  if (!(button instanceof HTMLButtonElement)) throw new Error(`#${form.id} has no submit button`);
  return button;
};

/** Written text stays in its form until the server has taken it. */
export function connectActs(comment: CommentForm, send: Send): void {
  const commentForm = byId('comment-form', HTMLFormElement);
  commentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const about = comment.about();
    const body = (planHash: string) => ({ planHash, ...about });
    if (await send(submitButton(commentForm), 'plan/comments', body)) comment.close();
  });

  const askForm = byId('ask-form', HTMLFormElement);
  const question = byId('ask-text', HTMLTextAreaElement);
  askForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = question.value;
    if (!(await send(submitButton(askForm), 'plan/ask', (planHash) => ({ planHash, text }))))
      return;
    if (question.value === text) question.value = '';
  });

  const revise = byId('revise', HTMLButtonElement);
  revise.addEventListener('click', () => send(revise, 'plan/revise', (planHash) => ({ planHash })));
  const approve = byId('approve', HTMLButtonElement);
  approve.addEventListener('click', () =>
    send(approve, 'approve-plan', (value) => ({ value, text: '' })),
  );
}
