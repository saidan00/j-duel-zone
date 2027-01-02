import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPace, pressPunch, stepPace, type Throw } from './beat.ts';
import { TUNING } from '../combat/rules.ts';

const B = TUNING.punch.beat;
const player = () => { const p = createPace(), at: number[] = []; let now = 0; const go: Throw = () => { at.push(now); return true };
  return { p, at, press(t: number) { now = t; pressPunch(p, now, go) }, step(t: number) { now = t; stepPace(p, now) } } };

test('hammering the button gives an even beat', () => {
  const a = player(); for (let f = 0; f < 600; f++) { a.step(f / 100); if (f % 3 === 0) a.press(f / 100) }
  const gaps = a.at.slice(1).map((t, i) => t - a.at[i]);
  assert.ok(a.at.length > 5); for (const g of gaps) assert.ok(g >= B.gap - 1e-9 && g < B.gap + 0.021, `${g}`);
});
test('a press a little early comes out on the beat, an earlier one is lost', () => {
  const a = player(); a.press(0); a.press(B.gap - B.early - 0.01); a.step(B.gap); assert.deepEqual(a.at, [0]);
  const b = player(); b.press(0); b.press(B.gap - B.early + 0.01); assert.deepEqual(b.at, [0]); b.step(B.gap - 0.01); assert.deepEqual(b.at, [0]); b.step(B.gap); assert.deepEqual(b.at, [0, B.gap]);
});
test('a clock that was set back does not block the punches', () => {
  const a = player(); a.press(500); a.press(100); assert.deepEqual(a.at, [500, 100]);
});
test('a punch that could not be thrown does not hold up the next one', () => {
  const a = player(); pressPunch(a.p, 0, () => false); a.press(0.01); assert.deepEqual(a.at, [0.01]);
});
