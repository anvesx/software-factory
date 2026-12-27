/** A reader sees each file the change touches, and is told when there is none. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleStudy } from '#packages/test-kit/study.ts';
import { studyText } from './study-text.ts';

const parts = {
  ...{ ticketId: 'V1-900', title: 'Add', goal: '', outOfScope: [], cause: '' },
  ...{ plan: { summary: 'Add it', steps: ['Add'], paths: ['a.ts'] }, visible: [], hiddenCount: 0 },
};
const study = sampleStudy('a.ts', 1, 'one');

test('names each file and what happens to it', () => {
  const impact = [{ path: 'b.ts', effect: 'It calls a.ts.' }];
  const text = studyText(parts, { ...study, impact }).join('\n');
  assert.ok(text.includes('## What else this touches\n\n- `b.ts`: It calls a.ts.\n'));
});

test('says that nothing else is touched', () => {
  const text = studyText(parts, { ...study, impact: [] }).join('\n');
  assert.ok(text.includes('## What else this touches\n\nNone found.\n'));
});
