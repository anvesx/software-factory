/** A small plan study with every part filled in, backed by one line of one real file. */
import type { PlanStudy } from '#contracts/handoff/plan-study.ts';

export function sampleStudy(path: string, line: number, quote: string): PlanStudy {
  const sources = [{ path, line, quote }];
  return {
    stories: [
      {
        title: 'See a rounded total',
        why: 'People pay this amount',
        test: 'Add 0.1 and 0.2',
        accepts: ['Given 0.1 and 0.2, When they are added, Then the total is 0.30'],
      },
    ],
    edgeCases: ['A negative amount'],
    requirements: ['The total has two decimals'],
    success: ['0.1 + 0.2 shows 0.30'],
    assumptions: ['One currency'],
    today: [{ says: 'The total is not rounded', sources }],
    alreadyDone: [],
    rules: [{ says: 'Money shows two decimals', sources }],
    impact: [],
    risks: [{ risk: 'A half cent goes the wrong way', answer: 'Test 0.005' }],
    choices: [
      {
        decision: 'Round at the end',
        why: 'One place',
        rejected: 'Round each part: errors add up',
      },
    ],
  };
}
