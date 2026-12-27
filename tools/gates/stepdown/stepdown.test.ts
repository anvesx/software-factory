import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkStepdown } from './stepdown.ts';

const problemsIn = (text: string, path = 'a.ts') => checkStepdown([{ path, text }]).problems;

test('a caller above its steps, in order, passes', () => {
  const story = `export function order() { check(); pay(); }
    function check() { look(); }
    function look() {}
    const pay = () => {};`;
  assert.deepEqual(problemsIn(story), []);
});

test('a step above its only caller is refused, naming both', () => {
  assert.deepEqual(problemsIn('function pay() {}\nfunction order() { pay(); }'), [
    'a.ts:1 pay sits above order, which calls it',
  ]);
});

test('a step passed by name counts as called', () => {
  assert.equal(problemsIn('const row = () => 1;\nconst all = (x) => x.map(row);').length, 1);
});

test('an unrelated function between a caller and its step is refused', () => {
  const text = 'function order() { pay(); }\nexport function other() {}\nfunction pay() {}';
  assert.deepEqual(problemsIn(text), ['a.ts:3 pay is cut off from order by other']);
});

test('a step shared by two callers sits below the first', () => {
  assert.deepEqual(
    problemsIn('const a = () => c();\nconst c = () => 1;\nconst b = () => c();'),
    [],
  );
});

test('two functions that call each other have no order to keep', () => {
  assert.deepEqual(problemsIn('function a() { b(); }\nfunction b() { a(); }'), []);
});

test('a property or a type with the same name is not a call', () => {
  const text = 'function pay() {}\nfunction order(x) { x.pay(); return { pay: 1 }; }';
  assert.deepEqual(problemsIn(text), []);
});

test('the methods of a class follow the same rule', () => {
  const text = 'class A {\n  #pay() {}\n  order() { this.#pay(); }\n}';
  assert.deepEqual(problemsIn(text), ['a.ts:2 #pay sits above order, which calls it']);
});

test('a class is not a step, so an error class may sit above the function that throws it', () => {
  assert.deepEqual(problemsIn('class Lost {}\nfunction find() { throw new Lost(); }'), []);
});

test('a helper used while the file loads may sit first', () => {
  assert.deepEqual(problemsIn('const make = () => 1;\nconst TABLE = make();'), []);
});

test('only source files are counted, and a file that cannot be read is refused', () => {
  assert.equal(checkStepdown([{ path: 'a.md', text: '#' }]).checked, 0);
  assert.equal(problemsIn('function (').length, 1);
});
