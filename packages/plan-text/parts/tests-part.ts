/** The plan's tests: the ones the builder sees in full, and only a count of the hidden ones. */
import type { TestFile } from '#contracts/handoff/evidence.ts';
import { fence } from './code-marks.ts';

export function testsPart(visible: TestFile[], hiddenCount: number): string[] {
  if (visible.length === 0 && hiddenCount === 0) return [];
  return [
    '',
    '## Tests that must pass',
    ...visible.flatMap(testInFull),
    '',
    ...hiddenNote(hiddenCount),
  ];
}

function testInFull({ path, content }: TestFile): string[] {
  const marks = fence(content);
  return ['', `### \`${path}\``, '', marks, content.replace(/\n$/, ''), marks];
}

function hiddenNote(count: number): string[] {
  if (count === 0) return [];
  if (count === 1) {
    return ['1 more test file stays hidden from the builder, so it is not shown here.'];
  }
  return [`${count} more test files stay hidden from the builder, so they are not shown here.`];
}
