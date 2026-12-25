/** Reads fields out of an agent's JSON. Each function throws a message the agent can act on. */

export function asObject(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected a JSON object');
  }
  return value as Record<string, unknown>;
}

export function textField(from: Record<string, unknown>, name: string): string {
  const value = from[name];
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`"${name}" must be text`);
  return value;
}

export function textList(from: Record<string, unknown>, name: string): string[] {
  const value = from[name];
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`"${name}" must be a list of text`);
  }
  return value as string[];
}
