/** The records behind `sample-pull-request*.md`. Used only by tests. */
import { sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import type { Facts } from '../facts.ts';
import {
  HEX,
  sampleChecks,
  sampleComments,
  sampleHidden,
  samplePlan,
  sampleVisible,
} from './sample-records.ts';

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
  plan: samplePlan(),
  visible: sampleVisible(),
  hidden: sampleHidden(),
  checks: sampleChecks(),
  comments: sampleComments(),
  notes: [],
  ...over,
});
