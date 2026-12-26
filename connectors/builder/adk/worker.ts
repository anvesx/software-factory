/** Worker for the ADK agent: reads a job file, runs the model, prints one JSON answer. */
import { readFile, realpath } from 'node:fs/promises';
import { Gemini, InMemoryRunner, LlmAgent } from '@google/adk';
import { z } from 'zod';
import { messageOf, modelTools } from './model-tools.ts';

const [jobPath] = process.argv.slice(2);
if (!jobPath) process.exit(1);

const job = z
  .object({ prompt: z.string(), model: z.string(), folder: z.string(), doorPort: z.number() })
  .parse(JSON.parse(await readFile(jobPath, 'utf8')));

const base = `http://127.0.0.1:${job.doorPort}/gemini`;
const apiKey = 'dummy-key';

class DoorGemini extends Gemini {
  override getHttpOptions() {
    return { ...super.getHttpOptions(), baseUrl: base };
  }
}

const agent = new LlmAgent({
  name: 'reader',
  model: new DoorGemini({ model: job.model, apiKey }),
  instruction: 'Answer the question using only the tools. The folder is the workspace.',
  tools: modelTools(await realpath(job.folder)),
});

const runner = new InMemoryRunner({ agent, appName: 'factory' });
let text = '';
let error = '';
try {
  for await (const event of runner.runEphemeral({
    userId: 'factory',
    newMessage: { role: 'user', parts: [{ text: job.prompt }] },
    runConfig: { maxLlmCalls: 40 },
  })) {
    // Each event is one turn. Only the last turn is the answer: earlier ones lead to a tool.
    const parts = event.content?.parts ?? [];
    text = parts
      .filter((part) => part.text && !part.thought)
      .map((part) => part.text)
      .join('');
    if (event.errorMessage) error = event.errorMessage;
  }
} catch (thrown) {
  error = messageOf(thrown);
}
console.log(JSON.stringify(error ? { error } : { text }));
if (error) process.exitCode = 1;
