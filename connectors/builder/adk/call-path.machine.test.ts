/** The installed ADK keeps the agent-call path when it appends the Gemini model route. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { tempDir } from '#packages/test-kit/repo.ts';

const worker = path.join(import.meta.dirname, 'worker.ts');
const callId = '3c6b0c2f-502a-4d5d-905d-57a78341ef50';

test('ADK sends through /gemini/calls/<id>', { timeout: 30_000 }, async (t) => {
  const fake = await fakeGemini(t);
  const folder = await tempDir();
  const jobFile = path.join(folder, 'job.json');
  const job = {
    prompt: 'answer directly',
    model: 'gemini-3.5-flash',
    folder,
    baseUrl: `http://127.0.0.1:${fake.port}/gemini/calls/${callId}`,
  };
  await writeFile(jobFile, JSON.stringify(job));
  await promisify(execFile)(process.execPath, [worker, jobFile], { cwd: folder });
  assert.match(fake.asked[0]?.url ?? '', new RegExp(`^/gemini/calls/${callId}/v1beta/models/`));
});

async function fakeGemini(t: TestContext) {
  const asked: Array<{ url: string }> = [];
  const server = createServer(async (request, response) => {
    for await (const _ of request) {
      // The request must finish before the answer, as it does at the model door.
    }
    asked.push({ url: request.url ?? '' });
    const body = JSON.stringify({
      candidates: [{ content: { role: 'model', parts: [{ text: 'answer' }] } }],
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 },
    });
    response.writeHead(200, { 'content-type': 'text/event-stream' });
    response.end(`data: ${body}\r\n\r\n`);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('The fake Gemini has no port');
  return { asked, port: address.port };
}
