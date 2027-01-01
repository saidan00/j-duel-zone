import test from 'node:test';
import assert from 'node:assert/strict';
import { better, countAttack, createTally, grade } from './score.ts';
import type { Tally } from './score.ts';

const of = (o: Partial<Tally>): Tally => ({ ...createTally(), ...o });

test('each attack is counted once, under how it was answered', () => {
  let t = createTally();
  const hit = (result: 'hit' | 'blocked' | 'parried' | 'dodged', damage = 0, perfect = false) => { t = countAttack(t, { by: 'boss', result, damage, perfect }) };
  hit('parried'); hit('parried', 0, true); hit('blocked', 2); hit('hit', 9); hit('dodged');
  assert.deepEqual(t, of({ perfect: 1, parried: 1, dodged: 1, blocked: 1, hit: 1, damage: 11 }));
  assert.equal(countAttack(t, { by: 'player', result: 'hit', damage: 50 }), t, 'my own punches do not count');
});

test('clean and fast is S, scraping through is C', () => {
  assert.equal(grade(of({ perfect: 8, parried: 10, time: 60 }), 70, 100).rank, 'S');
  assert.equal(grade(of({ hit: 7, blocked: 6, parried: 1, damage: 95, time: 190 }), 70, 100).rank, 'C');
});

test('better play never lowers the points', () => {
  const base = of({ parried: 6, blocked: 4, hit: 4, damage: 50, time: 100 }), p = (t: Tally) => grade(t, 70, 100).points;
  assert.ok(p({ ...base, hit: 3, parried: 7 }) > p(base));
  assert.ok(p({ ...base, parried: 5, perfect: 1 }) > p(base));
  assert.ok(p({ ...base, damage: 40 }) > p(base));
  assert.ok(p({ ...base, time: 80 }) > p(base));
});

test('stays in range: no attacks at all, over-killed health, endless fight', () => {
  const none = grade(createTally(), 70, 100), worst = grade(of({ hit: 20, damage: 500, time: 9999 }), 70, 100);
  assert.equal(none.points, 100); assert.equal(worst.points, 0); assert.equal(worst.health, 0);
});

test('better() picks the higher rank', () => {
  assert.equal(better('B', 'A'), 'A'); assert.equal(better('S', 'C'), 'S'); assert.equal(better(undefined, 'C'), 'C'); assert.equal(better('B', undefined), 'B');
});
