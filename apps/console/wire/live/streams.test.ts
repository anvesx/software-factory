import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Route } from '../page.ts';
import { guard } from '../sign-in/guard.ts';
import { wrapStreams } from './streams.ts';

test('agent lines are typed out without the invisible marks', () => {
  let typed: string | undefined;
  const route: Route = {
    tiles: () => [],
    vm: { lanes: [{ lines: [{ text: guard('What should wave() say?') }] }] },
    live() {
      typed = this.vm?.lanes[0]?.lines[0]?.text;
    },
  };
  wrapStreams(route);
  route.live?.();
  assert.equal(typed, 'What should wave() say?');
  assert.notEqual(
    route.vm?.lanes[0]?.lines[0]?.text,
    typed,
    'the other boxes still need the marks',
  );
});
