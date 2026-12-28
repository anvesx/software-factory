/** The facts of one run, shared by the words tests. */
import type { Facts } from '../runs/facts.ts';

export const facts: Facts = {
  ...{
    id: 'V1-900',
    failed: false,
    failedIds: [],
    pausedByFactory: false,
    steps: 1,
    files: ['a.ts', 'b.ts'],
    lines: 9,
  },
  changed: [],
  checks: [
    { name: 'types', passed: true },
    { name: '<b>lint</b>', passed: false },
  ],
  questionIds: ['V1-901'],
};
