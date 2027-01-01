import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, upgrade } from './save.ts';
const old = (o: Record<string, unknown>) => (k: string) => o[k];

test('new player: empty block, current version', () => assert.deepEqual(upgrade(null, old({})), { v: SAVE_VERSION }));
test('the loose keys are all gathered, nothing is lost', () => {
  const o = { opts: { sound: false, lang: 'en', fins: ['kame', 'rush', 'none'], stance: 'weaving' }, binds: { guard: 'KeyP', stance: null }, best: 41, photoCfg: { mode: 'wrap', zoom: 1.4 } };
  assert.deepEqual(upgrade(null, old(o)), { v: SAVE_VERSION, ...o, news: 'buttons' });
});
test('finisher choice from very old versions', () => {
  const fins = (opts: object) => (upgrade(null, old({ opts })).opts as any).fins;
  assert.deepEqual(fins({ fin: 'kame' }), ['kame', 'punch', 'blaze']);
  assert.deepEqual(fins({ cut: false }), ['none', 'punch', 'kame']);
  assert.deepEqual(fins({ cut: true }), ['punch', 'kame', 'blaze']);
  assert.equal(fins({ sound: true }), undefined); // left to the game's default
  assert.equal('fin' in upgrade(null, old({ opts: { fin: 'kame' } })).opts!, false);
});
test('with a save in place the loose keys are not read any more', () => assert.equal(upgrade({ v: 1, best: 9 }, old({ best: 99 })).best, 9));
test('broken loose keys are skipped', () => assert.deepEqual(upgrade(null, old({ opts: 'x', binds: [1], best: 'abc', photoCfg: 3 })), { v: SAVE_VERSION }));
test('a broken save is rebuilt from the loose keys', () => { for (const bad of ['x', 5, [], {}, { v: 'a' }, { v: -1 }]) assert.equal(upgrade(bad, old({ best: 7 })).best, 7) });
test('a save from a newer game keeps its version and unknown fields', () => assert.deepEqual(upgrade({ v: 99, best: 3, gem: 5 }, old({})), { v: 99, best: 3, gem: 5 }));

const keys = (b: object) => upgrade({ v: 1, binds: { jab: 'KeyF', cross: 'KeyJ', hookL: 'KeyD', hookR: 'KeyK', upL: 'KeyR', upR: 'KeyU', bodyL: 'KeyV', bodyR: 'KeyN', rage: 'Space', guard: 'KeyS', ...b } }, old({})).binds;
test('eight punch keys become four: a changed left hand layout is kept, right hand keys go away', () => {
  assert.deepEqual(keys({ jab: 'KeyP' }), { straight: 'KeyP', hook: 'KeyD', upper: 'KeyR', body: 'KeyV', rage: 'Space', guard: 'KeyS' });
  assert.deepEqual(keys({ hookL: null }), { straight: 'KeyF', hook: 'KeyK', upper: 'KeyR', body: 'KeyV', rage: 'Space', guard: 'KeyS' }); // the left one was empty: the right one stands in
});
test('left hand keys never touched: the new defaults apply', () => assert.deepEqual(keys({ guard: 'KeyP', cross: 'KeyM' }), { rage: 'Space', guard: 'KeyP' }));
test('another action sits on a new default key: the old left hand layout stays instead', () => assert.deepEqual(keys({ guard: 'KeyL' }), { straight: 'KeyF', hook: 'KeyD', upper: 'KeyR', body: 'KeyV', rage: 'Space', guard: 'KeyL' }));
test('the note about the new buttons is only for people who have played', () => {
  assert.equal(upgrade({ v: 1, best: 3 }, old({})).news, 'buttons'); assert.equal(upgrade({ v: 1 }, old({})).news, undefined); assert.equal(upgrade({ v: 2, best: 3 }, old({})).news, undefined);
});
