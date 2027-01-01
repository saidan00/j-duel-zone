import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWER, RING, matchup } from './elements.ts';

test('each element beats the one after it', () => {
  for (const [a, d] of [['water', 'fire'], ['fire', 'wind'], ['wind', 'lightning'], ['lightning', 'earth'], ['earth', 'water']] as const) {
    assert.deepEqual(matchup(a, d), { relation: 'strong', damage: POWER.strong, posture: POWER.strong });
    assert.equal(matchup(d, a).relation, 'weak');
  }
});
test('same element, far apart, or a missing element is neutral', () => {
  for (const e of RING) assert.equal(matchup(e.id, e.id).damage, 1);
  assert.equal(matchup('water', 'wind').relation, 'neutral');
  assert.equal(matchup(undefined, 'fire').relation, 'neutral');
  assert.equal(matchup('fire', undefined).relation, 'neutral');
});
test('without Earth, Lightning and Water do not counter each other', () => {
  assert.equal(RING.find(e => e.id === 'earth')?.ready, false);
  assert.equal(matchup('lightning', 'water').relation, 'neutral');
  assert.equal(matchup('water', 'lightning').relation, 'neutral');
});
test('inserting one row into the table changes the ring', () => {
  const ring: { id: string }[] = [...RING.slice(0, 4), { id: 'wood' }, RING[4]];
  assert.equal(matchup('lightning', 'wood', ring).relation, 'strong');
  assert.equal(matchup('wood', 'earth', ring).relation, 'strong');
  assert.equal(matchup('lightning', 'earth', ring).relation, 'neutral');
});
