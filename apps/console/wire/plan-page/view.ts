// Draws what the server says about a plan. A part that did not change is left alone, so marked text stays marked.
import type { PlanTalk } from '#contracts/api/plan-talk.ts';
import { drawPlan } from './document.ts';
import { byId } from './elements.ts';
import type { ToHtml } from './library.ts';
import { drawChat, drawComments } from './remarks.ts';

type Changed = (part: string, value: unknown) => boolean;
type View = { toHtml: ToHtml; startComment: (section: string) => void };

/** Returns a function that draws one answer and says whether the plan itself was replaced. */
export function makeView({ toHtml, startComment }: View): (talk: PlanTalk) => boolean {
  const drawn = new Map<string, string>();
  const changed: Changed = (part, value) => {
    const now = JSON.stringify(value);
    if (drawn.get(part) === now) return false;
    drawn.set(part, now);
    return true;
  };
  return (talk) => {
    const before = drawn.has('hash');
    const replaced = changed('hash', talk.planHash) && before;
    drawTop(talk);
    if (changed('plan', [talk.planHash, talk.may.talk])) {
      const about = talk.may.talk ? startComment : null;
      drawPlan(byId('plan', HTMLElement), toHtml(talk.text), about);
    }
    drawRemarks(talk, changed, toHtml);
    show('body', true);
    return replaced;
  };
}

function drawTop(talk: PlanTalk): void {
  byId('ticket', HTMLElement).textContent = talk.ticketId;
  byId('title', HTMLElement).textContent = talk.title;
  byId('state', HTMLElement).textContent = stateOf(talk);
  document.title = `Plan for ${talk.ticketId}`;
  const hasRemarks = [...talk.comments, ...talk.chat].some((remark) => remark.current);
  show('approve', talk.may.approve);
  show('revise', talk.may.revise && hasRemarks);
  show('ask-form', talk.may.talk);
}

function stateOf({ open, may }: PlanTalk): string {
  if (!open) return 'This plan is no longer waiting for an answer.';
  return may.approve
    ? 'Waiting for your approval.'
    : 'Waiting for a person with the approver role.';
}

function show(id: string, visible: boolean): void {
  byId(id, HTMLElement).hidden = !visible;
}

function drawRemarks(talk: PlanTalk, changed: Changed, toHtml: ToHtml): void {
  if (changed('comments', talk.comments)) {
    drawComments(byId('comments', HTMLElement), talk.comments);
    show('no-comments', talk.comments.length === 0);
  }
  if (changed('chat', [talk.chat, talk.answering])) {
    drawChat(byId('chat', HTMLElement), talk.chat, talk.answering, toHtml);
  }
}
