import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedFiles } from './diff.ts';

test('a file that became a link is one file, though git prints it twice', () => {
  const removed = 'diff --git a/t b/t\ndeleted file mode 100644\n';
  const added = 'diff --git a/t b/t\nnew file mode 120000\n';
  assert.deepEqual(changedFiles(removed + added), ['t']);
});

test('only a newline starts a line, so odd characters in the code add no file', () => {
  const content = '+\rdiff --git a/x b/x\u2028diff --git a/y b/y\n';
  assert.deepEqual(changedFiles(`diff --git a/t b/t\n@@ -0,0 +1 @@\n${content}`), ['t']);
});

test('a tab in a name stays visible', () => {
  assert.deepEqual(changedFiles(String.raw`diff --git "a/a\tb" "b/a\tb"`), [String.raw`a\tb`]);
});
