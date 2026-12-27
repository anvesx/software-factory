/** Calculate cost and worst-case cost for Gemini API calls. */
import { z } from 'zod';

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

const validTokenCount = (v: unknown, def: number): number =>
  typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : def;

const GenSchema = z.object({
  maxOutputTokens: z
    .unknown()
    .optional()
    .transform((v) => validTokenCount(v, 65536)),
  candidateCount: z
    .unknown()
    .optional()
    .transform((v) => validTokenCount(v, 1)),
});

const BodySchema = z.object({ generationConfig: GenSchema.optional() });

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

export function worstCaseMicros(model: string, location: string, body: Uint8Array): number | null {
  let out = 65536;
  let cand = 1;
  try {
    const parsed = BodySchema.parse(JSON.parse(new TextDecoder().decode(body)));
    if (parsed.generationConfig !== undefined) {
      out = parsed.generationConfig.maxOutputTokens;
      cand = parsed.generationConfig.candidateCount;
    }
  } catch {
    /* use defaults */
  }

  return costMicros(model, location, { input: body.length, output: out * cand });
}
