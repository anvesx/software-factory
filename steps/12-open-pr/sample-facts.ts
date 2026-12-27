/** The records behind `sample-pull-request*.md`. Used only by tests. */
import { sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { sampleStudy } from '#packages/test-kit/study.ts';
import type { Facts } from './facts.ts';

const HEX = 'abcdef1234567890abcdef1234567890abcdef12';
const passed = (name: string) => ({ name, passed: true, detail: '' });

export const sampleFacts = (over: Partial<Facts> = {}): Facts => ({
  ticket: sampleTicket(),
  testFiles: sampleRepo().testFiles,
  patch: { base: HEX, commit: HEX, tree: HEX, patchId: HEX, worker: 'gemini-flash' },
  changes: [
    { status: 'M', path: 'src/a.ts', mode: '100644' },
    { status: 'A', path: 'src/a-total.test.ts', mode: '100644' },
  ],
  intent: { goal: 'People see the amount they pay', outOfScope: ['Other currencies'] },
  diagnosis: { base: HEX, cause: 'The sum is shown as it is', files: ['src/a.ts'] },
  plan: {
    summary: 'Round the total once',
    steps: ['Round the sum', 'Show two decimals'],
    paths: ['src/a.ts'],
    study: {
      ...sampleStudy('src/a.ts', 3, 'return a + b;'),
      impact: [{ path: 'src/page.ts', effect: 'Shows the rounded total' }],
    },
  },
  visible: {
    worker: 'gemini-pro',
    files: [{ path: 'src/a-total.test.ts', content: 'secret-free' }],
    names: ['0.1 and 0.2 give 0.30', 'a whole number keeps two decimals'],
  },
  hidden: {
    worker: 'gemini-checker',
    files: [{ path: 'src/hidden-place.test.ts', content: 'HIDDEN CONTENT' }],
    names: ['hidden name one', 'hidden name two'],
  },
  checks: [
    passed('the change keeps the rules'),
    passed('pnpm gate'),
    passed('0.1 and 0.2 give 0.30'),
    passed('a whole number keeps two decimals'),
    passed('hidden test 1'),
    passed('hidden test 2'),
  ],
  comments: [
    {
      id: 'c1',
      author: 'ana@example.com',
      section: 'Steps',
      quote: 'Round the sum',
      text: 'Round once, at the end',
      planHash: HEX,
    },
  ],
  notes: [],
  ...over,
});
