/** A small real repo with a rounding bug, and the answers a test writer would give for it. */
import type { RepoProfile } from '#contracts/handoff/repo.ts';
import type { Ticket } from '#contracts/ports/work/ticket-source.ts';
import { FakeAgent } from '#packages/test-kit/fakes.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { makeRemote, tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext, sampleRepo, sampleTicket } from '#packages/test-kit/samples.ts';
import { specifyStep } from './specify.ts';

export const SOURCE = 'export const total = (a, b) => a + b;\n';

const TIDY = `const fs = require('node:fs');
for (const f of fs.globSync('src/*.test.mjs')) {
  const text = fs.readFileSync(f, 'utf8');
  if (!text.includes('// tidied')) fs.writeFileSync(f, text + '// tidied\\n');
}`;

export const hiddenAnswer = answer('rounds too', [
  file('src/hidden.test.mjs', 'rounds too', '0.3'),
]);

export function visibleAnswer(expected = '0.3', path = 'src/a.test.mjs') {
  return answer('rounds', [file(path, 'rounds', expected)]);
}

export function file(path: string, name: string, expected: string) {
  return {
    path,
    content: `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { total } from './total.mjs';
test('${name}', () => assert.equal(total(0.1, 0.2), ${expected}));
`,
  };
}

export function answer(names: string | string[], files: { path: string; content: string }[]) {
  return JSON.stringify({ files, names: [names].flat() });
}

export async function setup(
  answers: string[],
  ticket: Partial<Ticket> = {},
  source = SOURCE,
  checks: Partial<RepoProfile> = {},
) {
  const remote = await makeRemote({ 'src/total.mjs': source, 'src/old.test.mjs': '' });
  const tidy = ['node', '-e', TIDY];
  const repo = sampleRepo({ remoteUrl: remote.url, tidy, ...checks });
  const workDir = await tempDir();
  const agent = new FakeAgent(answers);
  const context = sampleContext({ repo, ticket: sampleTicket(ticket) });
  await context.evidence.add('diagnosis', { base: remote.commit, cause: 'CAUSEMARK', files: [] });
  await context.evidence.add('plan', { summary: 'PLANMARK', steps: ['STEPMARK'], paths: ['src'] });
  const step = specifyStep({
    visibleAgent: 'sonnet',
    hiddenAgent: 'codex',
    agent,
    sandbox: openSandbox(),
    workDir,
  });
  return { agent, context, workDir, run: () => step(context) };
}
