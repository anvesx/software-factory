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

// A list with nothing in it has not said anything, so it does not count.
const all = (found: unknown[], wanted: string) =>
  found.length > 0 && found.every((value) => value === wanted);

const ran = (filter: unknown) =>
  all(values(filter, 'executionState'), 'EXECUTION_SUCCESS') &&
  all(values(filter, 'matchState'), 'NO_MATCH_FOUND');

// The port promises to look for hidden orders and secrets, whatever the template leaves out.
const REQUIRED = ['pi_and_jailbreak', 'sdp'];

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
    REQUIRED.every((required) => filters.some(([name]) => name === required)) &&
    filters.every(([, filter]) => ran(filter));
  if (!complete) throw new ModelArmorFailed('the text was not fully checked');
  return [];
}
