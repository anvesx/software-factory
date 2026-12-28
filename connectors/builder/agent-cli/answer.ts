/** Picks the answer out of what each command line tool prints around it. */
import { stripVTControlCharacters } from 'node:util';
import type { Worker } from '#contracts/ports/work/agent.ts';

export function answerIn(worker: Worker, output: string): string {
  const plain = stripVTControlCharacters(output).replaceAll('\r\n', '\n');
  if (worker === 'codex') return codexAnswer(plain).trim();
  if (worker === 'gemini') return plain.trim();
  return kiroAnswer(plain).trim();
}

/** Codex echoes the prompt, logs its tools and repeats the answer on stdout, so only the
 * last block headed `codex` is safe in whatever order the two streams were joined. */
function codexAnswer(output: string): string {
  const last = `\n${output}`.split('\ncodex\n').slice(1).at(-1) ?? '';
  return last.split(/^(?:hook: |tokens used$)/m)[0] ?? '';
}

function kiroAnswer(output: string): string {
  let text = output.replace(/^\[sandbox\] .*$|^\s*▸ Credits:.*$/gm, '');
  // Only a banner makes it safe to cut above `> `: without one, that is a quote in the answer.
  const reply = text.search(/^> /m);
  if (reply >= 0 && text.includes('All tools are now trusted')) text = text.slice(reply);
  return text.trim().replace(/^>(?: |$)/, '');
}
