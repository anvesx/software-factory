/** Opt-in: asks each real worker to write a file, through the real lock, door and settings. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { MemoryRunStore } from '#packages/test-kit/memory-store.ts';
import { startModelDoor } from '#services/model-door/model-door.ts';
import { makeFolders, makeParts } from './parts.ts';
import { settings } from './settings.ts';

const live = process.env.FACTORY_LIVE === '1';
const { workers, modelHosts } = settings();
const used = new Set([...workers.builders, workers.visible, workers.hidden, ...workers.reviewers]);

for (const worker of used) {
  test(`live: ${worker} writes a file`, { skip: !live, timeout: 200_000 }, async (t) => {
    const temp = await mkdtemp(path.join(tmpdir(), 'factory-live-'));
    const door = await startModelDoor({
      allowedHosts: modelHosts,
      port: 0,
      log: ({ host, allowed }) => allowed || t.diagnostic(`refused: ${host}`),
    });
    t.after(async () => {
      await door.close();
      await rm(temp, { recursive: true, force: true });
    });
    const chosen = { ...settings(), dataDir: path.join(temp, 'data') };
    await makeFolders(chosen);
    const { agent } = await makeParts(chosen, new MemoryRunStore(), door.port, {});
    const cwd = await mkdtemp(path.join(temp, 'work-'));
    await agent.ask({
      worker,
      prompt: 'Create a file named a.txt in the current folder, holding the word ok.',
      cwd,
      mode: 'edit',
      timeoutMs: 180_000,
    });
    assert.ok(existsSync(path.join(cwd, 'a.txt')), `${worker} did not create a.txt`);
  });
}
