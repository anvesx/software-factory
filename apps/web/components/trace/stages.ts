/** Fixed names and descriptions of the console's ten stages. */
import type { ConsoleStage } from '#contracts/api/console.ts';

/** `typical` is in seconds and stands in until the factory has history; 0 means nothing to time. */
type Meta = { name: string; typical: number; does: string; done: string };

function row(name: string, typical: number, does: string, done: string): Meta {
  return { name, typical, does, done };
}

export const STAGES: Record<ConsoleStage, Meta> = {
  intake: row(
    'Intake',
    60,
    'Reads the ticket, checks who asked, and names the work type.',
    'The ticket is accepted with a work type and a repo.',
  ),
  spec: row(
    'Spec',
    180,
    'Writes what done means as checks a machine can run.',
    'Acceptance checks exist, and one names the test that must fail today.',
  ),
  plan: row(
    'Plan',
    240,
    'Finds the files, picks the smallest change, and writes the steps.',
    'A plan with steps, files, cost and risk is ready for a person.',
  ),
  'gate-plan': row(
    'Approve plan',
    0,
    'A person reads the plan and approves it or sends it back.',
    'An approver has approved the plan.',
  ),
  build: row(
    'Build',
    840,
    'The builder edits code in a sandbox. Helpers only read.',
    'The change is committed on its own branch and local tests pass.',
  ),
  verify: row(
    'Verify',
    540,
    'Checks the change in a clean room the builder never touched.',
    'All proofs are in: fails first, passes after, no test edited, tests can fail.',
  ),
  review: row(
    'Review',
    180,
    'Reads the diff and the proofs, and writes one review card.',
    'The review card is on the pull request.',
  ),
  'gate-merge': row(
    'Approve merge',
    0,
    'A code owner reviews the pull request in GitHub.',
    'A code owner has approved in GitHub.',
  ),
  merge: row(
    'Merge',
    60,
    'Plain code rebases, re-runs the checks and merges.',
    'The pull request is merged.',
  ),
  watch: row(
    'Watch',
    0,
    'Plain code watches production for this change for 7 days.',
    'Seven quiet days. If the error returns, the ticket reopens.',
  ),
};
