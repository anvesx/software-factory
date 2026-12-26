/** Reads Model Armor's answer: findings, an empty list only for a full check, or an error. */
import type { TextFinding } from '#contracts/ports/text-filter.ts';

export class ModelArmorFailed extends Error {
  constructor(reason: string) {
    super(`Model Armor: ${reason}`);
    this.name = 'ModelArmorFailed';
  }
}

type Fields = Record<string, unknown>;

const fields = (value: unknown): Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : {};

// Each filter nests its states at its own depth, so they are searched for by name.
function values(node: unknown, name: string): unknown[] {
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    key === name ? [value] : values(value, name),
  );
}

// Model Armor gives no excerpt.
const finding = (rule: string): TextFinding => ({ rule, excerpt: '' });

const ran = (filter: unknown) => {
  const states = values(filter, 'executionState');
  return states.length > 0 && states.every((state) => state === 'EXECUTION_SUCCESS');
};

export function findings(body: unknown): TextFinding[] {
  const result = fields(fields(body).sanitizationResult);
  const filters = Object.entries(fields(result.filterResults));
  // Matches come first: one is enough to refuse the text, however far the other filters got.
  const matched = filters.filter(([, filter]) =>
    values(filter, 'matchState').includes('MATCH_FOUND'),
  );
  if (matched.length > 0) return matched.map(([name]) => finding(name));
  if (result.filterMatchState === 'MATCH_FOUND') return [finding('model-armor')];

  const complete =
    result.invocationResult === 'SUCCESS' &&
    result.filterMatchState === 'NO_MATCH_FOUND' &&
    filters.length > 0 &&
    filters.every(([, filter]) => ran(filter));
  if (!complete) throw new ModelArmorFailed('the text was not fully checked');
  return [];
}
