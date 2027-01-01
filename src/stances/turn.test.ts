import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REST, takeHand, type Side, type Turn } from './turn.ts';
const fresh = (): Turn => ({ next: 0, at: -99 });

test('presses in a row go left, right, left', () => { const t = fresh(); assert.deepEqual([0, .2, .4, .6].map(s => takeHand(t, [0, 0], s)), [0, 1, 0, 1]) });
test('after a rest the left hand starts again', () => {
  const t = fresh(); takeHand(t, [0, 0], 0);
  assert.equal(takeHand({ ...t }, [0, 0], REST - .01), 1);
  assert.equal(takeHand({ ...t }, [0, 0], REST + .01), 0);
});
test('the hand whose turn it is is busy: the other one punches, and the turn follows it', () => {
  const t = fresh(); takeHand(t, [0, 0], 0); // right is next
  assert.equal(takeHand(t, [0, 1], .1), 0);
  assert.equal(takeHand(t, [0, 0], .2), 1);
});
test('both busy: keep the turn, unless only the other hand still has room for a waiting punch', () => {
  assert.equal(takeHand({ next: 1, at: 0 }, [1, 1], .1), 1);
  assert.equal(takeHand({ next: 1, at: 0 }, [1, 2], .1), 0);
  assert.equal(takeHand({ next: 1, at: 0 }, [2, 2], .1), 1);
});
test('a tap on one side uses that hand even when it is busy, then the other hand is next', () => {
  const t = fresh(); assert.equal(takeHand(t, [0, 2], 0, 1), 1); assert.equal(t.next, 0);
  for (const s of [0, 1] as Side[]) assert.equal(takeHand(t, [0, 0], 5, s), s);
});
