import test from 'node:test';
import assert from 'node:assert/strict';
import { CAP, ease, hurt, jolt, strength } from './recoil.ts';

const HIP = -.9, BACK = [0, 0, -1];

test('a blow high up throws the body back, one low on the belly folds it', () => {
  assert.ok(jolt([0, .5, .4], BACK, 2, HIP, 0).turn[1] < 0);
  assert.ok(jolt([0, -.6, .4], BACK, 2, HIP, 0).turn[1] > 0);
  assert.ok(jolt([0, .5, .4], BACK, 2, HIP, 0).root[2] < 0);
});

test('a blow on one side twists it, one down the middle takes turns', () => {
  assert.ok(jolt([.45, .3, .3], BACK, 1, HIP, 0).turn[0] > 0);
  assert.ok(jolt([-.45, .3, .3], BACK, 1, HIP, 1).turn[0] < 0);
  assert.equal(jolt([0, .3, .4], BACK, 1, HIP, 0).side, -jolt([0, .3, .4], BACK, 1, HIP, 1).side);
});

test('the head is thrown back when hit there, otherwise it snaps forward', () => {
  assert.ok(jolt([0, 1.1, .4], BACK, 1, HIP, 0).head[0] < 0);
  assert.ok(jolt([0, .2, .4], BACK, 1, HIP, 0).head[0] > 0);
});

test('the arms fly out and toward the player, the near one more', () => {
  const k = jolt([.5, .3, .3], BACK, 1, HIP, 0);
  assert.ok(k.L[0] < 0 && k.R[0] > 0 && k.L[2] > 0 && k.R[2] > k.L[2]);
});

test('nothing explodes', () => {
  assert.equal(strength(0), 0);
  assert.ok(strength(.1) > .3 && strength(99) <= 1.5);
  const k = jolt([9, 9, 9], [5, -5, -5], 99, HIP, 0);
  for (const v of [...k.root, ...k.turn]) assert.ok(Math.abs(v) < 2 * CAP.turn);
});

test('pain builds with hits and fades in about half a second', () => {
  let p = hurt(0, strength(.2));
  assert.ok(p > .4 && p < 1);
  for (let i = 0; i < 20; i++) p = hurt(p, strength(.2));
  assert.equal(p, 1);
  assert.equal(ease(p, .5), 0);
  assert.equal(hurt(.5, 0), .5);
});
