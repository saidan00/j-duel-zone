import test from 'node:test';
import assert from 'node:assert/strict';
import { lockedStances, readProgress, stateOf, win } from './progress.ts';

const LIST = [{ key: 'a', scene: 'x', reward: { stance: 'fire' }, par: 60 }, { key: 'b', scene: 'y', par: 60 }, { key: 'c', reward: { stance: 'sword' }, par: 60 }];

test('bosses open one after another', () => {
  assert.deepEqual(stateOf(LIST, {}, 'a'), { state: 'open' });
  assert.deepEqual(stateOf(LIST, {}, 'b'), { state: 'locked', after: 'a' });
  const p = win({}, 'a', 'B', 90).progress;
  assert.deepEqual(stateOf(LIST, p, 'b'), { state: 'open' });
  assert.deepEqual(stateOf(LIST, win(p, 'b', 'C', 90).progress, 'c'), { state: 'soon' }, 'its turn, but not made yet');
});

test('a reward stance is locked until that boss is beaten', () => {
  assert.deepEqual(lockedStances(LIST, {}), ['fire', 'sword']);
  assert.deepEqual(lockedStances(LIST, win({}, 'a', 'C', 90).progress), ['sword']);
});

test('the best rank and the best time are kept separately', () => {
  const one = win({}, 'a', 'A', 90), two = win(one.progress, 'a', 'C', 70), three = win(two.progress, 'a', 'S', 95);
  assert.equal(one.first, true); assert.equal(one.bestTime, false, 'the first win is not a new record');
  assert.deepEqual([two.first, two.bestRank, two.bestTime], [false, false, true]);
  assert.deepEqual(three.progress.a, { wins: 3, rank: 'S', time: 70 }); assert.deepEqual([three.bestRank, three.bestTime], [true, false]);
});

test('a broken save never crashes', () => {
  for (const x of [undefined, null, 5, 'x', [1], { a: null }, { a: { wins: 'many' } }, { a: { wins: 0 } }]) assert.deepEqual(readProgress(x), {});
  assert.deepEqual(readProgress({ a: { wins: 2.5, rank: 'Z', time: -1 }, b: { wins: 1, rank: 'A', time: 40 } }), { a: { wins: 2 }, b: { wins: 1, rank: 'A', time: 40 } });
});
