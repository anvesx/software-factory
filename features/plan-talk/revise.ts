/** Turns the comments and the talk into the one note the planner reads when it plans again. */
import { BadRequest } from '#contracts/api/http.ts';
import type { FoundPlan } from './open-plan.ts';
import { remarksOn } from './open-plan.ts';

type Remarks = Awaited<ReturnType<typeof remarksOn>>;

export async function revisionNote(plan: FoundPlan): Promise<string> {
  const { comments, chat, answering } = await remarksOn(plan);
  if (answering) throw new BadRequest('The agent is still answering. Wait a moment.');
  if (comments.length + chat.length === 0) {
    throw new BadRequest('Comment on the plan or ask about it first.');
  }
  return [...commentLines(comments), ...talkLines(chat)].join('\n\n');
}

function commentLines(comments: Remarks['comments']): string[] {
  if (comments.length === 0) return [];
  const numbered = comments.map((comment, index) => {
    const about = comment.quote === '' ? '' : `, about "${comment.quote.replace(/\s+/g, ' ')}"`;
    const place = `${index + 1}. In "${comment.section}"${about}`;
    return `${place}, ${comment.author} wrote: ${setIn(comment.text)}`;
  });
  return ['Comments on the plan:', ...numbered];
}

/** Sets later lines in, so no text can look like the start of another person's remark. */
function setIn(text: string): string {
  return text.replace(/\r?\n|\r/g, '\n   ');
}

function talkLines(chat: Remarks['chat']): string[] {
  if (chat.length === 0) return [];
  const said = chat.map((message) => `${message.author ?? 'The agent'}: ${setIn(message.text)}`);
  return ['Talk about the plan:', ...said];
}
