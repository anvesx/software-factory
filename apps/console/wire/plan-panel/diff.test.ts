import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedFiles, changedLines } from './diff.ts';

/** What `git diff --no-renames` prints for each kind of change. */
const EDITED = `diff --git a/greet.mjs b/greet.mjs
index 3367afd..3e75765 100644
--- a/greet.mjs
+++ b/greet.mjs
@@ -1 +1,2 @@
-old
+new
+++count;
 same
`;
const DELETED = `diff --git a/gone b/gone.sql b/gone b/gone.sql
deleted file mode 100644
index 5626abf..0000000
--- a/gone b/gone.sql
+++ /dev/null
@@ -1,2 +0,0 @@
--- a comment
-one
`;
const BINARY = `diff --git a/pic.bin b/pic.bin
new file mode 100644
index 0000000..835cad7
Binary files /dev/null and b/pic.bin differ
`;
const EMPTY = `diff --git a/empty b/empty
new file mode 100644
index 0000000..e69de29
`;
const MODE = `diff --git a/run.sh b/run.sh
old mode 100644
new mode 100755
`;
const ACCENT = String.raw`diff --git "a/caf\303\251 \"1\" \\303.txt" "b/caf\303\251 \"1\" \\303.txt"
new file mode 100644
index 0000000..7898192
--- /dev/null
+++ "b/caf\303\251 \"1\" \\303.txt"
@@ -0,0 +1 @@
+a
`;

test('every kind of change names its file, not only edits', () => {
  const all = EDITED + DELETED + BINARY + EMPTY + MODE + ACCENT;
  const names = [
    'greet.mjs',
    'gone b/gone.sql',
    'pic.bin',
    'empty',
    'run.sh',
    'café "1" \\303.txt',
  ];
  assert.deepEqual(changedFiles(all), names);
});

test('lines are counted from the content, whatever they start with', () => {
  assert.equal(changedLines(EDITED), 3);
  assert.equal(changedLines(DELETED + BINARY + EMPTY + MODE), 2);
});

test('a line of code that looks like a diff header is not a file', () => {
  const inside = EDITED.replace(' same', '+diff --git a/x b/x\n++++ b/y');
  assert.deepEqual(changedFiles(inside), ['greet.mjs']);
  assert.equal(changedLines(inside), 5);
});

test('no diff is no files and no lines', () => {
  assert.deepEqual([changedFiles(''), changedLines('')], [[], 0]);
});
