/** A run that has been diagnosed, with a real repo behind it, for the plan step's tests. */
import type { Plan } from '#contracts/handoff/evidence.ts';
import type { PlanStudy } from '#contracts/handoff/plan-study.ts';
import type { Worker } from '#contracts/ports/work/agent.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo } from '#packages/test-kit/samples.ts';
import { sampleStudy } from '#packages/test-kit/study.ts';
import { planStep } from './plan.ts';

export const TOTAL = 'export const total = (a, b) => a + b;';
const USER = "import { total } from './a.ts';";

export const repoFiles = {
  'AGENTS.md': 'Rules live in docs.\n',
  'docs/money.md': '# Money\n\nMoney always shows two decimals.\n',
  'src/a.ts': `// The total\n${TOTAL}\n`,
  'src/b.ts': `${USER}\nconsole.log(total(1, 2));\n`,
};

export const study: PlanStudy = {
  ...sampleStudy('src/a.ts', 2, TOTAL),
  rules: [
    {
      says: 'Money shows two decimals',
      sources: [{ path: 'docs/money.md', line: 3, quote: 'Money always shows two decimals.' }],
    },
  ],
  impact: [{ path: 'src/b.ts', effect: 'It prints the rounded total' }],
};

export const good = {
  summary: 'Round the total',
  steps: ['Round it'],
  paths: ['src/a.ts'],
  study,
} satisfies Plan;

export async function setUp(...args: (object | ((base: string) => object) | Worker)[]) {
  const worker: Worker = typeof args.at(-1) === 'string' ? (args.pop() as Worker) : 'sonnet';
  const answers = args as (object | ((base: string) => object))[];
  const { url, commit } = await makeRemote(repoFiles);
  const context = sampleContext({
    repo: sampleRepo({ remoteUrl: url, protectedPaths: ['src/keys'] }),
  });
  await context.evidence.add('intent', { goal: 'Show 0.30', outOfScope: ['currencies'] });
  await context.evidence.add('diagnosis', {
    base: commit,
    cause: 'No rounding',
    files: ['src/a.ts'],
  });
  const agent = new FakeAgent(
    answers.map((answer) => JSON.stringify(typeof answer === 'function' ? answer(commit) : answer)),
  );
  const workDir = await tempDir();
  const step = planStep({ agent, workDir, worker });
  return { context, agent, workDir, run: () => step(context) };
}
