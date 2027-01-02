import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REST, takeHand, takeMove, type Side, type Turn } from './turn.ts';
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
test('random hands: 1 to 3 punches in a row, then the other hand', () => {
  const draw = (...l: number[]) => () => l.shift()!, run = (...l: number[]) => { const t = fresh(), r = draw(...l); return (n: number) => Array.from({ length: n }, (_, i) => takeHand(t, [0, 0], i * .3, undefined, r)).join('') };
  assert.equal(run(0, .99, .5, 0)(7), '0111001');
  let seed = 7; const t = fresh(), many = Array.from({ length: 3000 }, (_, i) => takeHand(t, [0, 0], i * .3, undefined, () => (seed = seed * 16807 % 2147483647) / 2147483647)).join('');
  const runs = many.match(/0+|1+/g)!.slice(0, -1);
  for (const n of [1, 2, 3]) assert.ok(runs.filter(r => r.length === n).length > runs.length * .28, `runs of ${n}`);
  assert.ok(runs.every(r => r.length <= 3));
});
test('random hands: a busy hand passes to the other one, which starts its own run', () => {
  const t = fresh(), long = () => .99;
  assert.equal(takeHand(t, [0, 0], 0, undefined, long), 0);
  assert.equal(takeHand(t, [1, 0], .1, undefined, long), 1);
  assert.deepEqual([.2, .3, .4].map(s => takeHand(t, [0, 0], s, undefined, long)), [1, 1, 0]);
});
test('a run does not leak into the other buttons', () => {
  const t = fresh(); takeHand(t, [0, 0], 0, undefined, () => .99); // two more from the left were drawn
  assert.deepEqual([.2, .4, .6].map(s => takeHand(t, [0, 0], s)), [0, 1, 0]);
});
test('one button, two moves: they alternate and start over after a rest', () => {
  const t = { n: 0, at: -99 };
  assert.deepEqual([0, .2, .4, .6].map(s => takeMove(t, 2, s)), [0, 1, 0, 1]);
  assert.equal(takeMove({ ...t }, 2, .6 + REST - .01), 0); assert.equal(takeMove({ n: 0, at: 0 }, 2, REST + .01), 0);
  assert.equal(takeMove({ n: 2, at: 0 }, 3, .1), 0);
});
