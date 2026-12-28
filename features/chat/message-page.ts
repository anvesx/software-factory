/** Validates the one-direction message cursor used by the timeline. */
import { BadRequest } from '#contracts/api/http.ts';

export function messagePage(query: Record<string, string>): {
  after?: number;
  before?: number;
} {
  const after = position(query.after);
  const before = position(query.before);
  if (after !== undefined && before !== undefined) {
    throw new BadRequest('Use after or before, not both.');
  }
  return {
    ...(after === undefined ? {} : { after }),
    ...(before === undefined ? {} : { before }),
  };
}

function position(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const found = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(found)) {
    throw new BadRequest('Message position is invalid.');
  }
  return found;
}
