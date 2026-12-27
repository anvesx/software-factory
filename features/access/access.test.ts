// Tests the role-to-action access contract.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Action } from '#contracts/api/actions.ts';
import { ACTIONS } from '#contracts/api/actions.ts';
import type { Role } from '#contracts/api/console.ts';
import { ROLES } from '#contracts/api/console.ts';
import { allowedActions, can, roleOf } from './access.ts';

test('each action starts at its stated lowest role', () => {
  const lowest: { action: Action; role: Role; below: Role | null }[] = [
    { action: 'view', role: 'viewer', below: null },
    { action: 'start', role: 'requester', below: 'viewer' },
    { action: 'answer', role: 'requester', below: 'viewer' },
    { action: 'send-back', role: 'approver', below: 'requester' },
    { action: 'pause', role: 'approver', below: 'requester' },
    { action: 'stop', role: 'approver', below: 'requester' },
    { action: 'steer', role: 'approver', below: 'requester' },
    { action: 'approve-plan', role: 'approver', below: 'requester' },
    { action: 'approve-merge', role: 'owner', below: 'approver' },
  ];
  for (const { action, role, below } of lowest) {
    assert.equal(can(role, action), true);
    if (below) assert.equal(can(below, action), false);
  }
});

test('a viewer may only view', () => {
  assert.deepEqual(allowedActions('viewer'), ['view']);
});

test('allowed actions agree with can for every role', () => {
  for (const role of ROLES) {
    assert.deepEqual(
      allowedActions(role),
      ACTIONS.filter((action) => can(role, action)),
    );
  }
});

test('an unknown person and __proto__ have no role', () => {
  const people: Record<string, Role> = { 'owner@factory.local': 'owner' };
  assert.equal(roleOf(people, 'nobody@factory.local'), null);
  assert.equal(roleOf(people, '__proto__'), null);
});

test('email lookup ignores letter case and surrounding spaces', () => {
  assert.equal(roleOf({ 'owner@factory.local': 'owner' }, ' Owner@Factory.local '), 'owner');
});

test('case-variant duplicate emails throw DuplicatePerson', () => {
  const people: Record<string, Role> = {
    'Owner@Factory.local': 'owner',
    'owner@factory.local': 'owner',
  };
  assert.throws(() => roleOf(people, 'nobody@factory.local'), { name: 'DuplicatePerson' });
});
