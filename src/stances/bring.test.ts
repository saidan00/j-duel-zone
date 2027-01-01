import test from 'node:test';
import assert from 'node:assert/strict';
import { looksOf, owned, putStance, readBring, stanceOf } from './bring.ts';

const LIST = [{ id: 'box' }, { id: 'bare', look: 'box' }, { id: 'fire' }, { id: 'sword' }];

test('a look counts as its stance', () => {
  assert.equal(stanceOf(LIST, 'bare'), 'box');
  assert.deepEqual(looksOf(LIST, 'bare'), ['box', 'bare']);
  assert.deepEqual(looksOf(LIST, 'fire'), ['fire']);
  assert.deepEqual(owned(LIST, ['sword']), ['box', 'fire']);
});

test('nothing chosen yet: the stance in hand, then another one the player owns', () => {
  assert.deepEqual(readBring(undefined, LIST, ['fire', 'sword'], 'bare'), ['bare']);
  assert.deepEqual(readBring(undefined, LIST, ['sword'], 'fire'), ['fire', 'box']);
  assert.deepEqual(readBring(null, LIST, ['sword'], 'sword'), ['box', 'fire']);
});

test('a saved choice keeps only what may be brought', () => {
  assert.deepEqual(readBring(['bare'], LIST, []), ['bare']);
  assert.deepEqual(readBring(['fire', 'box'], LIST, ['fire']), ['box']);
  assert.deepEqual(readBring(['box', 'bare', 'sword', 'fire'], LIST, []), ['box', 'sword']);
  assert.deepEqual(readBring([7, 'gone', null], LIST, []), ['box']);
  assert.deepEqual(readBring([], LIST, []), ['box']);
});

test('filling the slots', () => {
  assert.deepEqual(putStance(['box'], 1, 'fire', LIST), ['box', 'fire']);
  assert.deepEqual(putStance(['box', 'fire'], 0, 'sword', LIST), ['sword', 'fire']);
  assert.deepEqual(putStance(['bare', 'fire'], 1, 'box', LIST), ['fire', 'bare']);
  assert.deepEqual(putStance(['box'], 1, 'bare', LIST), ['box']);
  assert.deepEqual(putStance(['box', 'fire'], 0, 'bare', LIST), ['bare', 'fire']);
  assert.deepEqual(putStance(['box', 'fire'], 1, '', LIST), ['box']);
  assert.deepEqual(putStance(['box', 'fire'], 0, '', LIST), ['box', 'fire']);
});
