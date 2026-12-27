import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunDetail } from '#contracts/api/console.ts';
import { at, detail, seconds, stages } from '../../runs/sample.ts';
import { linesOf } from './lines.ts';

const lines = (over: Partial<RunDetail>) => linesOf(detail(over), stages, seconds(0));

test('each note is a line in its own stage, timed from the start of the run', () => {
  const history = [{ at: at(2), actor: 'factory', stage: 'plan' as const, note: 'Planned' }];
  const [line] = lines({ history });
  assert.deepEqual(line, {
    ...{ t: 120, seg: 2, stage: 'plan', agent: 'plan agent', kind: 'note', text: 'Planned' },
  });
});

test('a note by a person names that person', () => {
  const history = [
    { at: at(3), actor: 'ana@factory.local', stage: 'gate-plan' as const, note: 'Too big' },
  ];
  const [line] = lines({ history });
  assert.equal(line?.text, 'ana@factory.local: Too big');
  assert.equal(line?.agent, 'Factory');
});

test('an empty note makes no line', () => {
  const history = [{ at: at(2), actor: 'factory', stage: 'plan' as const, note: '' }];
  assert.deepEqual(lines({ history }), []);
});

test('checks pass or fail in Verify and findings show in Review', () => {
  const checks = [
    { name: 'tests', passed: true, detail: '' },
    { name: 'types', passed: false, detail: 'TS2322' },
  ];
  const found = lines({ stage: 'review', checks, findings: ['No test for empty'] });
  assert.deepEqual(
    found.map((line) => [line.stage, line.kind, line.text]),
    [
      ['verify', 'pass', 'tests passed'],
      ['verify', 'fail', 'types failed: TS2322'],
      ['review', 'note', 'No test for empty'],
    ],
  );
});

test('an open question is marked for the card, in the stage that asked it', () => {
  const [line] = lines({ questions: ['Which greeting?'] });
  assert.deepEqual([line?.stage, line?.x, line?.text], ['plan', 1, 'Question: Which greeting?']);
});

test('a note to the builder is a line that says whether it was read', () => {
  const note = { author: 'eve@example.com', text: 'Keep it small' };
  const [read, waiting] = lines({
    notes: [
      { ...note, at: at(3), read: true },
      { ...note, at: at(4), read: false },
    ],
  });
  assert.equal(read?.text, 'eve@example.com to the builder: Keep it small (read)');
  assert.equal(waiting?.text, 'eve@example.com to the builder: Keep it small (not read yet)');
  assert.deepEqual([read?.kind, read?.t], ['note', 180]);
});
