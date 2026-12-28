/** The installed Antigravity SDK keeps the call path when it appends its Gemini model route. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { tempDir } from '#packages/test-kit/repo.ts';
import { startFakeGemini } from './fake-gemini.ts';

const worker = path.join(import.meta.dirname, 'worker', 'worker.py');
const python = path.resolve('.venv-antigravity/bin/python');
const callId = '3c6b0c2f-502a-4d5d-905d-57a78341ef50';

test('Antigravity sends through /gemini/calls/<id>', { timeout: 120_000 }, async (t) => {
  const fake = await startFakeGemini(t, [[{ text: 'answer' }]]);
  const folder = await tempDir();
  const state = await tempDir();
  const jobFile = path.join(state, 'job.json');
  const job = {
    prompt: 'answer directly',
    model: 'gemini-3.5-flash',
    folder,
    baseUrl: `http://127.0.0.1:${fake.port}/gemini/calls/${callId}`,
    port: 0,
    state,
  };
  await writeFile(jobFile, JSON.stringify(job));
  await promisify(execFile)(python, [worker, jobFile], { cwd: path.dirname(worker) });
  assert.match(fake.asked[0]?.url ?? '', new RegExp(`^/gemini/calls/${callId}/v1beta/models/`));
});
