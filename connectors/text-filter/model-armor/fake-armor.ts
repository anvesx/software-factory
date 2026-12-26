/** Model Armor's answer for the tests, in the shape its REST reference gives. */
import { modelArmor } from './model-armor.ts';

export const TOKEN = 'test-access-token';
export const TEMPLATE = 'projects/p/locations/europe-west4/templates/tickets';
const HOST = 'https://modelarmor.europe-west4.rep.googleapis.com';

export type Answer = () => Promise<Response>;

const ran = (matchState: string) => ({ executionState: 'EXECUTION_SUCCESS', matchState });

/** One answer in which every filter ran and found nothing. */
export function clean(): Record<string, unknown> {
  const no = ran('NO_MATCH_FOUND');
  return {
    filterMatchState: 'NO_MATCH_FOUND',
    invocationResult: 'SUCCESS',
    filterResults: {
      csam: { csamFilterFilterResult: no },
      malicious_uris: { maliciousUriFilterResult: no },
      rai: { raiFilterResult: { ...no, raiFilterTypeResults: { dangerous: no } } },
      pi_and_jailbreak: { piAndJailbreakFilterResult: no },
      sdp: { sdpFilterResult: { inspectResult: no } },
    },
  };
}

/** The clean answer with some of its fields replaced. */
export function answer(change: object = {}, filters: object = {}): Answer {
  const base = clean();
  const filterResults = { ...(base.filterResults as object), ...filters };
  return async () => Response.json({ sanitizationResult: { ...base, filterResults, ...change } });
}

export const found = ran('MATCH_FOUND');
export const skipped = { executionState: 'EXECUTION_SKIPPED', matchState: 'NO_MATCH_FOUND' };

export function fakeArmor(reply: Answer = answer()) {
  const texts: string[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = `${init?.method} ${String(input)}`;
    if (request !== `POST ${HOST}/v1/${TEMPLATE}:sanitizeUserPrompt`) {
      throw new Error(`unexpected request: ${request}`);
    }
    const auth = new Headers(init?.headers).get('authorization');
    if (auth !== `Bearer ${TOKEN}`) return new Response(`bad ${auth}`, { status: 401 });
    texts.push(JSON.parse(String(init?.body)).userPromptData.text);
    // A real fetch rejects when its signal aborts, so the fake does too.
    const aborted = new Promise<never>((_, reject) => {
      const signal = init?.signal;
      signal?.addEventListener('abort', () => reject(signal.reason));
    });
    return Promise.race([reply(), aborted]);
  };
  const filter = modelArmor({
    template: TEMPLATE,
    token: async () => TOKEN,
    fetch,
    timeoutMs: 50,
  });
  return { filter, texts };
}
