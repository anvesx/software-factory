/** The plan, tests and checks used by the pull request text samples. */
import { sampleStudy } from '#packages/test-kit/study.ts';
import type { Facts } from '../facts.ts';

export const HEX = 'abcdef1234567890abcdef1234567890abcdef12';

export function samplePlan(): NonNullable<Facts['plan']> {
  return {
    summary: 'Round the total once',
    steps: ['Round the sum', 'Show two decimals'],
    paths: ['src/a.ts'],
    study: {
      ...sampleStudy('src/a.ts', 3, 'return a + b;'),
      impact: [{ path: 'src/page.ts', effect: 'Shows the rounded total' }],
    },
  };
}

export function sampleVisible(): NonNullable<Facts['visible']> {
  return {
    worker: 'gemini-pro',
    files: [{ path: 'src/a-total.test.ts', content: 'secret-free' }],
    names: ['0.1 and 0.2 give 0.30', 'a whole number keeps two decimals'],
  };
}

export function sampleHidden(): NonNullable<Facts['hidden']> {
  return {
    worker: 'gemini-checker',
    files: [{ path: 'src/hidden-place.test.ts', content: 'HIDDEN CONTENT' }],
    names: ['hidden name one', 'hidden name two'],
  };
}

export function sampleChecks(): Facts['checks'] {
  return [
    passed('the change keeps the rules'),
    passed('pnpm gate'),
    passed('0.1 and 0.2 give 0.30'),
    passed('a whole number keeps two decimals'),
    passed('hidden test 1'),
    passed('hidden test 2'),
  ];
}

function passed(name: string) {
  return { name, passed: true, detail: '' };
}

export function sampleComments(): Facts['comments'] {
  return [
    {
      id: 'c1',
      author: 'ana@example.com',
      section: 'Steps',
      quote: 'Round the sum',
      text: 'Round once, at the end',
      planHash: HEX,
    },
  ];
}
