/** Count tokens from Google's usage metadata in JSON responses. */
import { z } from 'zod';

const UsageMetadataSchema = z.object({
  promptTokenCount: z.number().int().nonnegative(),
  toolUsePromptTokenCount: z.number().int().nonnegative().default(0),
  candidatesTokenCount: z.number().int().nonnegative().default(0),
  thoughtsTokenCount: z.number().int().nonnegative().default(0),
});

function readAnswers(text: string): unknown[] {
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [parsed];
  } catch {
    const answers: unknown[] = [];
    const blocks = text.split(/\r\n\r\n|\n\n/);
    for (const block of blocks) {
      const lines = block.split(/\r\n|\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data:')) {
          const jsonText = trimmed.slice(5).trim();
          try {
            answers.push(JSON.parse(jsonText));
          } catch {
            // Skip lines that don't parse
          }
        }
      }
    }
    return answers;
  }
}

function countTokens(answer: unknown): { input: number; output: number } | null {
  if (typeof answer !== 'object' || answer === null) {
    return null;
  }
  const obj = answer as Record<string, unknown>;
  if (!('usageMetadata' in obj)) {
    return null;
  }
  const parsed = UsageMetadataSchema.safeParse(obj.usageMetadata);
  if (!parsed.success) {
    return null;
  }
  const usage = parsed.data;
  const input = usage.promptTokenCount + usage.toolUsePromptTokenCount;
  const output = usage.candidatesTokenCount + usage.thoughtsTokenCount;
  return { input, output };
}

export function tokensUsed(text: string): { input: number; output: number } | null {
  const answers = readAnswers(text);
  let lastValid: { input: number; output: number } | null = null;
  for (const answer of answers) {
    const count = countTokens(answer);
    if (count !== null) {
      lastValid = count;
    }
  }
  return lastValid;
}
