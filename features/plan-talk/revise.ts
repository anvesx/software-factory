/** Turns the comments and the talk into the one note the planner reads when it plans again. */
import { BadRequest } from '#contracts/api/http.ts';
import type { FoundPlan } from './open-plan.ts';
import { remarksOn } from './open-plan.ts';

/** Sets later lines in, so no text can look like the start of another person's remark. */
const setIn = (text: string) => text.replace(/\r?\n|\r/g, '\n   ');

export async function revisionNote(plan: FoundPlan): Promise<string> {
  const { comments, chat, answering } = await remarksOn(plan);
  if (answering) throw new BadRequest('The agent is still answering. Wait a moment.');
  if (comments.length + chat.length === 0) {
    throw new BadRequest('Comment on the plan or ask about it first.');
  }
  const lines: string[] = [];
  if (comments.length > 0) lines.push('Comments on the plan:');
  comments.forEach((comment, index) => {
    const about = comment.quote === '' ? '' : `, about "${comment.quote.replace(/\s+/g, ' ')}"`;
    const place = `${index + 1}. In "${comment.section}"${about}`;
    lines.push(`${place}, ${comment.author} wrote: ${setIn(comment.text)}`);
  });
  if (chat.length > 0) lines.push('Talk about the plan:');
  for (const message of chat)
    lines.push(`${message.author ?? 'The agent'}: ${setIn(message.text)}`);
  return lines.join('\n\n');
}
