import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, upgrade } from './save.ts';
const old = (o: Record<string, unknown>) => (k: string) => o[k];

test('người chơi mới: khối trống, đúng phiên bản', () => assert.deepEqual(upgrade(null, old({})), { v: SAVE_VERSION }));
test('các ô rời được gom đủ, không mất gì', () => {
  const o = { opts: { sound: false, lang: 'en', fins: ['kame', 'rush', 'none'], stance: 'weaving' }, binds: { jab: 'KeyP', hookL: null }, best: 41, photoCfg: { mode: 'wrap', zoom: 1.4 } };
  assert.deepEqual(upgrade(null, old(o)), { v: SAVE_VERSION, ...o });
});
test('lựa chọn finisher của các bản rất cũ', () => {
  const fins = (opts: object) => (upgrade(null, old({ opts })).opts as any).fins;
  assert.deepEqual(fins({ fin: 'kame' }), ['kame', 'punch', 'blaze']);
  assert.deepEqual(fins({ cut: false }), ['none', 'punch', 'kame']);
  assert.deepEqual(fins({ cut: true }), ['punch', 'kame', 'blaze']);
  assert.equal(fins({ sound: true }), undefined); // để mặc định của game quyết
  assert.equal('fin' in upgrade(null, old({ opts: { fin: 'kame' } })).opts!, false);
});
test('đã có bản lưu thì không đọc ô cũ nữa', () => assert.equal(upgrade({ v: 1, best: 9 }, old({ best: 99 })).best, 9));
test('ô cũ hỏng thì bỏ qua', () => assert.deepEqual(upgrade(null, old({ opts: 'x', binds: [1], best: 'abc', photoCfg: 3 })), { v: SAVE_VERSION }));
test('bản lưu hỏng thì làm lại từ ô cũ', () => { for (const bad of ['x', 5, [], {}, { v: 'a' }, { v: -1 }]) assert.equal(upgrade(bad, old({ best: 7 })).best, 7) });
test('bản lưu của game mới hơn: giữ số phiên bản và ô lạ', () => assert.deepEqual(upgrade({ v: 99, best: 3, gem: 5 }, old({})), { v: 99, best: 3, gem: 5 }));
