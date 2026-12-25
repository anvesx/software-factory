/** Checks what the agent claims about the code against the files the commit really holds. */
import type { Check } from '#packages/agent-kit/ask-json.ts';
import { asObject, textField, textList } from '#packages/agent-kit/read-fields.ts';
import { isInsideAny } from '#packages/change-rules/inside.ts';

export type Answer = { cause: string; files: string[] };

export function checkAnswer(inCommit: Set<string>, allowed: string[]): Check<Answer> {
  return (value) => {
    const answer = asObject(value);
    const cause = textField(answer, 'cause');
    const files = [...new Set(textList(answer, 'files'))];
    if (files.length < 1 || files.length > 12) throw new Error('"files" must name 1 to 12 files');
    const madeUp = files.filter((file) => !inCommit.has(file));
    if (madeUp.length > 0) throw new Error(`These files do not exist: ${madeUp.join(', ')}`);
    if (answer.newFile !== true && !files.some((file) => isInsideAny(file, allowed))) {
      throw new Error(
        `No file is inside ${allowed.join(', ')}. Name one, or add "newFile": true if a new file is needed`,
      );
    }
    return { cause, files };
  };
}
