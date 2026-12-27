/** Says what each stage of a run really does. */
import type { StageInfo, Stages } from './types.ts';

type Words = Partial<Pick<StageInfo, 'agents' | 'does' | 'done'>>;

/** What each stage really does in this version. The design's demo named helpers that never run. */
const WORDS: Record<string, Words> = {
  spec: {
    does: 'Writes the tests that say what done means, before any code.',
    done: 'The tests exist, and they fail on the code as it is today.',
  },
  plan: {
    agents: ['Planner'],
    done: 'A plan with its steps and files is ready for a person.',
  },
  build: {
    agents: ['Builder'],
    does: 'The builder edits code in a sandbox.',
    done: 'The change is ready to be checked.',
  },
  verify: {
    agents: [],
    does: 'Plain code checks the change in a clean room the builder never touched.',
    done: 'Every check has passed.',
  },
  review: {
    does: 'Reads the change and the check results, and writes its findings.',
    done: 'The review is ready for a code owner.',
  },
  'gate-merge': {
    does: 'A code owner reads the change and approves it here.',
    done: 'A code owner has approved the merge.',
  },
  merge: {
    does: 'Plain code merges the exact change that was approved.',
    done: 'The change is on the main branch.',
  },
  watch: {
    does: 'Plain code runs the full check on the main branch once, right after the merge.',
    done: 'The main branch is healthy after the merge.',
  },
};

/**
 * Corrects the stages in place, because the design's scripts already hold them. No stage has a
 * known length, so its typical time is endless: `rules-time.ts` finds every estimate by that word.
 */
export function correctStages(stages: Stages): void {
  for (const stage of Object.values(stages)) {
    Object.assign(stage, WORDS[stage.id]);
    if (stage.kind !== 'gate') stage.typ = Number.POSITIVE_INFINITY;
  }
}
