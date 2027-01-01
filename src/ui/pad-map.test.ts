import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindable, nearest, padAction, padKind, padLabel, rebindPad, type PadBinds } from './pad-map.ts';
const binds = (): PadBinds => ({ straight: 2, hook: 3, upper: 1, body: 0, guard: 4, stance: 6, burst: 7 });
const none = () => false, burst = (b: number) => b === 7;

test('controller type from the browser id', () => {
  assert.equal(padKind('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(padKind('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), 'ps');
  assert.equal(padKind('DualSense Wireless Controller'), 'ps');
  assert.equal(padKind('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'), 'nintendo');
  assert.equal(padKind('some unknown stick'), 'xbox');
});
test('a button plays its move, or a finisher while burst is held', () => {
  const b = binds();
  assert.deepEqual([2, 3, 1, 0, 4, 6, 7, 5].map(x => padAction(b, x, none)), ['straight', 'hook', 'upper', 'body', 'guard', 'stance', null, null]);
  assert.deepEqual([2, 3, 1, 0, 4].map(x => padAction(b, x, burst)), ['rage', 'rage2', 'rage3', 'body', 'guard']);
});
test('labels follow the controller and the bindings', () => {
  const b = binds();
  assert.equal(padLabel('xbox', b, 'hook'), 'Y'); assert.equal(padLabel('ps', b, 'rage'), 'R2+□'); assert.equal(padLabel('nintendo', b, 'body'), 'B');
  b.burst = null; assert.equal(padLabel('ps', b, 'rage'), ''); b.guard = null; assert.equal(padLabel('ps', b, 'guard'), '');
});
test('rebinding swaps with the action that had the button', () => {
  const b = binds();
  assert.equal(rebindPad(b, 'guard', 2), 'straight'); assert.equal(b.guard, 2); assert.equal(b.straight, 4);
  assert.equal(rebindPad(b, 'guard', 5), null); assert.equal(rebindPad(b, 'guard', 5), null); assert.equal(b.guard, 5);
  assert.equal(new Set(Object.values(b)).size, 7);
});
test('menu buttons cannot be bound', () => assert.deepEqual([0, 7, 8, 9, 10, 11, 12, 15].map(bindable), [true, true, false, false, true, true, false, false]));
test('the D-pad goes to the nearest item in that direction', () => {
  const at = (x: number, y: number, w = 40, h = 40) => ({ x, y, w, h });
  const grid = [at(0, 0), at(50, 0), at(0, 50), at(50, 50), at(0, 100, 90)];
  assert.equal(nearest(grid, 0, 'right'), 1); assert.equal(nearest(grid, 0, 'down'), 2); assert.equal(nearest(grid, 1, 'down'), 3);
  assert.equal(nearest(grid, 3, 'down'), 4); assert.equal(nearest(grid, 4, 'up'), 2); assert.equal(nearest(grid, 1, 'right'), -1); assert.equal(nearest(grid, 0, 'up'), -1);
  assert.equal(nearest([at(200, 0), at(0, 90)], 0, 'down'), 1); // nothing right below: take the next row anyway
  assert.equal(nearest([at(200, 0), at(0, 90)], 0, 'left'), -1); // but left and right stay on the row
  assert.equal(nearest([], 0, 'down'), -1); assert.equal(nearest(grid, -1, 'down'), 0);
});
