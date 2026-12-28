/** Assigns allow-listed evidence fields to the trace's ten stage cards. */
// biome-ignore lint/style/noExcessiveLinesPerFile: this ten-stage allow-list is intentionally adjacent for review.
import type { Fact } from '#contracts/api/trace.ts';
import type { EvidenceMap } from '#contracts/handoff/evidence.ts';
import { fact } from './fact.ts';

type Read = Pick<
  EvidenceMap,
  | 'intent'
  | 'diagnosis'
  | 'plan'
  | 'checks'
  | 'review'
  | 'pull-request'
  | 'merge'
  | 'plan-approval'
  | 'plan-note'
  | 'feedback'
>;
export type StageFacts = Record<string, { input: Fact[]; output: Fact[] }>;

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: one table deliberately names ten stages.
export function stageFacts(read: { [K in keyof Read]: Read[K] | null }): StageFacts {
  return {
    intake: io(
      [],
      [fact('goal', read.intent?.goal), fact('out of scope', read.intent?.outOfScope)],
    ),
    spec: io(
      [fact('goal', read.intent?.goal)],
      [fact('cause', read.diagnosis?.cause), fact('visible test names', names(read.checks))],
    ),
    plan: io(
      [fact('cause', read.diagnosis?.cause)],
      [fact('plan summary', read.plan?.summary), fact('steps', read.plan?.steps)],
    ),
    'gate-plan': io(
      [fact('plan summary', read.plan?.summary)],
      [
        fact('approver', read['plan-approval']?.payload.approver),
        fact('send-back notes', read['plan-note']?.text),
      ],
    ),
    build: io(
      [fact('plan steps', read.plan?.steps), fact('feedback', read.feedback?.problems)],
      [fact('commit', read.merge?.commit)],
    ),
    verify: io([fact('commit', read.merge?.commit)], checks(read.checks)),
    review: io(
      [fact('check names', names(read.checks))],
      [fact('findings', read.review?.findings), pull(read['pull-request'])],
    ),
    'gate-merge': io(
      [pull(read['pull-request'])],
      [fact('merge approver', read['plan-approval']?.payload.approver)],
    ),
    merge: io([pull(read['pull-request'])], [fact('commit', read.merge?.commit)]),
    watch: io([fact('merge commit', read.merge?.commit)], []),
  };
}

function checks(value: EvidenceMap['checks'] | null): Fact[] {
  return [
    fact('check names', names(value)),
    fact(
      'pass/fail',
      value?.map((check) => `${check.name}: ${check.passed ? 'pass' : 'fail'}`),
    ),
    fact(
      'detail',
      value?.map((check) => check.detail),
    ),
  ];
}
function names(value: EvidenceMap['checks'] | null): string[] | undefined {
  return value?.map((check) => check.name);
}
function pull(value: EvidenceMap['pull-request'] | null): Fact {
  return fact('PR', value ? [`${value.number}`, value.url] : undefined);
}
function io(input: Fact[], output: Fact[]): { input: Fact[]; output: Fact[] } {
  return { input, output };
}
