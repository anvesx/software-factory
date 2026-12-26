/** Tests to find real bugs in the watcher/assignments system */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { watched, card } from './fixtures.ts';
import { watchOnce } from './watcher.ts';

// Test 1: What happens if one person's feed fails?
// Expected: Other people's cards should still be processed
test('one person whose feed throws does not stop others', async () => {
  const { boards, look, deps, starts, logged } = watched();
  
  // Do initial look (cards are "assigned before connecting")
  await look();
  
  // Now set up both people (they're now "new assignments")
  boards.ana = [card('A-1')];
  boards.ben = [card('B-1')];
  
  console.log('Before look, starts:', starts);
  
  // Make ana's feed throw
  const originalFeedFor = deps.feedFor;
  deps.feedFor = async (connection: any) => {
    console.log('feedFor called for', connection.userId);
    if (connection.userId === 'ana') {
      console.log('Throwing for ana');
      throw new Error('Pulse refused the token');
    }
    return originalFeedFor(connection);
  };
  
  await look();
  
  console.log('After look, starts:', starts);
  console.log('logged:', logged);
  
  // Ana's error should be logged
  assert.ok(logged.some((l: string) => l.includes('ana')), 'ana error should be logged');
  
  // Ben's card should still be started
  console.log('Expected ben B-1 in starts:', starts);
  assert.equal(starts.length, 1, `expected 1 start but got ${starts.length}: ${starts.join(', ')}`);
  assert.equal(starts[0], 'ben B-1', `expected 'ben B-1' but got '${starts[0]}'`);
});

// Test 2: Just ben, with card assigned AFTER initial look
test('just ben, card assigned after initial look', async () => {
  const { boards, look, starts, logged } = watched();
  
  // Initial look (no cards)
  await look();
  
  // Now assign ben's card (this should be a "new assignment")
  boards.ben = [card('B-1')];
  
  console.log('Before look, starts:', starts);
  
  await look();
  
  console.log('After look, starts:', starts);
  
  assert.equal(starts.length, 1, `expected 1 start but got ${starts.length}`);
  assert.equal(starts[0], 'ben B-1');
});

// Test 3: Just ana, with card assigned AFTER initial look
test('just ana, card assigned after initial look', async () => {
  const { boards, look, starts, logged } = watched();
  
  // Initial look (no cards)
  await look();
  
  // Now assign ana's card (this should be a "new assignment")
  boards.ana = [card('A-1')];
  
  console.log('Before look, starts:', starts);
  
  await look();
  
  console.log('After look, starts:', starts);
  
  assert.equal(starts.length, 1, `expected 1 start but got ${starts.length}`);
  assert.equal(starts[0], 'ana A-1');
});
