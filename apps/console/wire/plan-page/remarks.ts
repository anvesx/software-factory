/** Draw the comments and chat messages in the sidebar. */
import type { PlanComment, PlanMessage } from '#contracts/api/plan-talk.ts';
import type { ToHtml } from './library.ts';

const make = (tag: string, text: string, className?: string): HTMLElement => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
};

export function drawComments(place: HTMLElement, comments: PlanComment[]): void {
  place.innerHTML = '';
  for (const c of comments) {
    const li = document.createElement('li');
    if (!c.current) li.className = 'old';
    const head = document.createElement('p');
    head.append(make('b', c.author), ` on ${c.section}`);
    li.append(head);
    if (c.quote) {
      const bq = document.createElement('blockquote');
      bq.textContent = c.quote;
      li.append(bq);
    }
    li.append(make('p', c.text));
    if (!c.current) li.append(make('small', 'On an earlier plan'));
    place.append(li);
  }
}

export function drawChat(
  place: HTMLElement,
  chat: PlanMessage[],
  answering: boolean,
  toHtml: ToHtml,
): void {
  place.innerHTML = '';
  for (const m of chat) {
    const li = document.createElement('li');
    if (!m.current) li.className = 'old';
    const head = make('b', m.author ?? 'Agent');
    li.append(head);
    if (m.author) {
      li.append(make('p', m.text));
    } else {
      const div = document.createElement('div');
      div.className = 'chat-answer';
      div.innerHTML = toHtml(m.text);
      li.append(div);
    }
    place.append(li);
  }
  if (answering) {
    const li = make('li', 'The agent is reading the code…');
    place.append(li);
  }
}
