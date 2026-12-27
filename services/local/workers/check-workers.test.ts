/** Who may build, who may write each test set, and who may review. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Settings } from '../env/settings.ts';
import { settings } from '../env/settings.ts';
import { up } from '../server/up.ts';
import { checkWorkers } from './check-workers.ts';

const good: Settings['workers'] = {
  builders: ['sonnet', 'glm'],
  visible: 'opus',
  hidden: 'codex',
  reviewers: ['codex', 'glm'],
  reader: 'sonnet',
};
const refused = (change: Partial<Settings['workers']>, message: RegExp) =>
  assert.throws(() => checkWorkers({ ...good, ...change }), { name: 'BadWorkers', message });

test('the local settings pass: Gemini Flash builds, and two other models write the test sets', () => {
  const { workers } = settings();
  checkWorkers(workers);
  assert.deepEqual(workers, {
    builders: ['gemini-flash', 'gemini-flash', 'gemini-flash'],
    visible: 'gemini-pro',
    hidden: 'gemini-checker',
    reviewers: ['gemini-pro'],
    reader: 'gemini-pro',
  });
});

test('a builder that writes the visible tests is refused', () => {
  refused({ visible: 'glm' }, /glm.*visible/);
});

test('a builder that writes the hidden tests is refused', () => {
  refused({ builders: ['sonnet', 'codex'] }, /codex.*hidden/);
});

test('one worker writing both test sets is refused', () => {
  refused({ hidden: 'opus' }, /opus may not write both test sets/);
});

test('no builder is refused', () => {
  refused({ builders: [] }, /builder/);
});

test('a builder with no other worker to review it is refused', () => {
  refused({ reviewers: [] }, /sonnet.*review/);
  refused({ builders: ['sonnet', 'glm'], reviewers: ['glm'] }, /glm.*review/);
});

test('one reviewer is enough when it builds nothing', () => {
  checkWorkers({ ...good, reviewers: ['codex'] });
});

test('the factory refuses bad workers before it starts anything', async () => {
  const made = settings();
  // No remote there, so a start that skipped the check stops before the database or a port.
  const repo = { ...made.repo, remoteUrl: 'file:///nowhere/remote.git' };
  const workers = { ...made.workers, visible: 'gemini-flash' as const };
  await assert.rejects(up({ ...made, repo, workers }), /gemini-flash.*visible/);
});
