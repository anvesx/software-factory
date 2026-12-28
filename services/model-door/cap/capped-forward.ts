/** Wraps the forward call with a daily spending limit, reserving before and settling after. */

import { FactoryStopped } from '#contracts/ports/guards/factory-switch.ts';
import { DailyLimitReached } from '#contracts/ports/guards/spending.ts';
import type { DoorLine } from '../model-door.ts';
import { worstCaseMicros } from '../usage/prices.ts';
import type { GoogleDoor, ModelRequest } from '../vertex/vertex-forward.ts';
import { forward } from '../vertex/vertex-forward.ts';
import { reply } from '../vertex/vertex-helpers.ts';
import { countOnTheWay } from './counted-answer.ts';
import { safeSettle } from './settle.ts';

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
    id = await google.spending.reserve({
      model: request.model,
      micros: worst,
      callId: request.callId,
    });
  } catch (error) {
    if (error instanceof DailyLimitReached || error instanceof FactoryStopped) {
      return reply(403, error.message);
    }
    return reply(
      503,
      'The spending record could not be read, so no Gemini call was made. Check that Postgres is running.',
    );
  }
  const { answer, free } = await forward(request, google, log);
  if (free) {
    await safeSettle(google.spending, id, { micros: 0, inputTokens: 0, outputTokens: 0 });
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
