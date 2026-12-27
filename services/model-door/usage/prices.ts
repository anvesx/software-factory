/** Calculate cost and worst-case cost for Gemini API calls. */

// Prices from https://cloud.google.com/vertex-ai/generative-ai/pricing
// Read 2026-12-27, US cents per million tokens.
// gemini-3.8-flash uses its higher price from 1 January 2027.
type Price = { input: number; output: number };
const PRICES = new Map<string, Price & { long?: Price }>([
  ['gemini-3.5-flash', { input: 150, output: 900 }],
  ['gemini-3.5-flash-lite', { input: 30, output: 250 }],
  ['gemini-3.1-flash-lite', { input: 25, output: 150 }],
  ['gemini-3.8-flash', { input: 150, output: 750 }],
  ['gemini-3.1-pro-preview', { input: 200, output: 1200, long: { input: 400, output: 1800 } }],
]);
/** Above this many tokens in the question, some models charge their long price for everything. */
const LONG_QUESTION = 200_000;

/** What Google allows when a request names no answer length. */
const LONGEST_ANSWER = 65_536;

export function worstCaseMicros(model: string, location: string, body: Uint8Array): number | null {
  return costMicros(model, location, { input: body.length, output: mostAnswerTokens(body) });
}

export function costMicros(
  model: string,
  location: string,
  tokens: { input: number; output: number },
): number | null {
  const listed = PRICES.get(model);
  if (listed === undefined) return null;
  const price = (tokens.input > LONG_QUESTION && listed.long) || listed;
  const percent = location === 'global' ? 100 : 110;
  const total = tokens.input * price.input + tokens.output * price.output;
  return Math.ceil((total * percent) / 10_000);
}

function mostAnswerTokens(body: Uint8Array): number {
  let request: unknown;
  try {
    request = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return LONGEST_ANSWER;
  }
  const configs = settings(request, 'generationConfig');
  const lengths = configs.map((config) =>
    largest(settings(config, 'maxOutputTokens'), LONGEST_ANSWER),
  );
  const answers = configs.map((config) => largest(settings(config, 'candidateCount'), 1));
  return Math.max(...(lengths.length > 0 ? lengths : [LONGEST_ANSWER])) * Math.max(1, ...answers);
}

/** Google reads maxOutputTokens and max_output_tokens as the same setting, so both are found. */
function settings(from: unknown, name: string): unknown[] {
  return Object.entries(from ?? {})
    .filter(([key]) => key.replaceAll('_', '').toLowerCase() === name.toLowerCase())
    .map(([, value]) => value);
}

function largest(values: unknown[], usual: number): number {
  const counts = values.map((value) =>
    Number.isInteger(value) && Number(value) > 0 ? Number(value) : usual,
  );
  return counts.length > 0 ? Math.max(...counts) : usual;
}
