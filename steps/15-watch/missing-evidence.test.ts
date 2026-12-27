/** The watch step refuses to run without the merge record it watches. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CodeHost } from '#contracts/ports/work/code-host.ts';
import type { TicketSource } from '#contracts/ports/work/ticket-source.ts';
import { openSandbox } from '#packages/test-kit/open-sandbox.ts';
import { tempDir } from '#packages/test-kit/repo.ts';
import { sampleContext } from '#packages/test-kit/samples.ts';
import { watchStep } from './watch.ts';

test('a run with no merge record is refused', async () => {
  const deps = { sandbox: openSandbox(), codeHost: {} as CodeHost, tickets: {} as TicketSource };
  const step = watchStep({ ...deps, workDir: await tempDir() });
  await assert.rejects(step(sampleContext()), /merge/);
});
