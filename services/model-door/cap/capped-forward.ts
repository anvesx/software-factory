/** Wraps the forward call with a daily spending limit, reserving before and settling after. */
import type { Spending } from '#contracts/ports/guards/spending.ts';
import { DailyLimitReached } from '#contracts/ports/guards/spending.ts';
import type { DoorLine } from '../model-door.ts';
import { costMicros, worstCaseMicros } from '../usage/prices.ts';
import { tokensUsed } from '../usage/usage.ts';
import type { GoogleDoor, ModelRequest } from '../vertex/vertex-forward.ts';
import { forward } from '../vertex/vertex-forward.ts';
import { reply } from '../vertex/vertex-helpers.ts';
export async function cappedForward(
  request: ModelRequest,
  google: GoogleDoor,
  log: (line: DoorLine) => void,
): Promise<Response> {
  const worst = worstCaseMicros(request.model, google.location, request.body);
  if (worst === null) {
    return reply(
      403,
      `${request.model} has no known price, so it cannot be kept under the daily limit. Add it to services/model-door/usage/prices.ts.`,
    );
  }
  let id: string;
  try {
    id = await google.spending.reserve({ model: request.model, micros: worst });
  } catch (error) {
    if (error instanceof DailyLimitReached) {
      return reply(403, error.message);
    }
    return reply(
      503,
      'The spending record could not be read, so no Gemini call was made. Check that Postgres is running.',
    );
  }
  const { answer, free } = await forward(request, google, log);
  if (free) {
    await safeSettle(google.spending, id, 0);
    return answer;
  }
  return countOnTheWay({
    answer,
    spending: google.spending,
    id,
    model: request.model,
    location: google.location,
  });
}

type CountedAnswer = Pick<ModelRequest, 'model'> & {
  answer: Response;
  spending: Spending;
  id: string;
  location: string;
};

/** Passes the answer on piece by piece, and saves the real cost once all of it has gone by. */
function countOnTheWay({ answer, spending, id, model, location }: CountedAnswer): Response {
  const chunks: Uint8Array[] = [];
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      chunks.push(chunk);
      controller.enqueue(chunk);
    },
    async flush() {
      const text = Buffer.concat(chunks).toString('utf-8');
      const tokens = tokensUsed(text);
      const cost = tokens ? costMicros(model, location, tokens) : null;
      if (cost !== null) await safeSettle(spending, id, cost);
    },
  });
  const body = answer.body?.pipeThrough(counter) ?? null;
  return new Response(body, { status: answer.status, headers: answer.headers });
}

async function safeSettle(spending: Spending, id: string, micros: number): Promise<void> {
  try {
    await spending.settle(id, micros);
  } catch {
    // Safe to ignore: the higher amount stays counted for the day.
  }
}
