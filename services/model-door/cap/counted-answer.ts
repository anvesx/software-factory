/** Counts a streamed Gemini answer and settles its real money and token use at the end. */
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { costMicros } from '../usage/prices.ts';
import { tokensUsed } from '../usage/usage.ts';
import type { ModelRequest } from '../vertex/vertex-forward.ts';
import { safeSettle } from './settle.ts';

type CountedAnswer = Pick<ModelRequest, 'model'> & {
  answer: Response;
  spending: Spending;
  id: string;
  location: string;
};

/** Passes the answer on piece by piece, and saves the real cost once all of it has gone by. */
export function countOnTheWay({ answer, spending, id, model, location }: CountedAnswer): Response {
  const chunks: Uint8Array[] = [];
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      chunks.push(chunk);
      controller.enqueue(chunk);
    },
    async flush() {
      const tokens = tokensUsed(Buffer.concat(chunks).toString('utf-8'));
      const micros = tokens ? costMicros(model, location, tokens) : null;
      if (micros !== null && tokens) {
        await safeSettle(spending, id, {
          micros,
          inputTokens: tokens.input,
          outputTokens: tokens.output,
        });
      }
    },
  });
  const body = answer.body?.pipeThrough(counter) ?? null;
  return new Response(body, { status: answer.status, headers: answer.headers });
}
