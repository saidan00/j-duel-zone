import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventQueue, PRIORITY, emitAll } from './events.ts';

type M = { a: number; b: number };
const make = (limit?: number) => {
  const errors: unknown[] = [];
  return { errors, q: new EventQueue<M>(e => errors.push(e), limit) };
};

test('người nghe chạy theo priority, bằng nhau thì theo thứ tự đăng ký; chỉ chạy khi flush', () => {
  const { q } = make(), log: string[] = [];
  q.on('a', () => log.push('score'), PRIORITY.score);
  q.on('a', () => log.push('target'), PRIORITY.target);
  q.on('a', () => log.push('audio1'), PRIORITY.audio);
  q.on('a', () => log.push('audio2'), PRIORITY.audio);
  q.emit('a', 1);
  assert.deepEqual(log, []);
  q.flush();
  assert.deepEqual(log, ['score', 'audio1', 'audio2', 'target']);
});
test('emit trong lúc flush: cùng lần flush, sau các sự kiện đang chờ', () => {
  const { q } = make(), log: string[] = [];
  q.on('a', n => { log.push('a' + n); if (n === 1) { q.emit('b', 9); q.flush(); log.push('after') } });
  q.on('b', n => log.push('b' + n));
  q.emit('a', 1); q.emit('a', 2); q.flush();
  assert.deepEqual(log, ['a1', 'after', 'a2', 'b9']);
});
test('vòng lặp vô tận thì ném lỗi rõ ràng, lần flush sau vẫn sạch', () => {
  const { q } = make(20);
  let count = 0;
  const off = q.on('a', n => { count++; q.emit('a', n) });
  q.emit('a', 1);
  assert.throws(() => q.flush(), /quá 20 sự kiện.*a → a/);
  assert.equal(count, 20);
  q.flush();
  assert.equal(count, 20);
  off(); q.emit('a', 1); q.flush();
  assert.equal(count, 20);
});
test('huỷ đăng ký chỉ gỡ đúng lượt đó', () => {
  const { q } = make();
  let n = 0;
  const f = () => { n++ };
  const off = q.on('a', f); q.on('a', f);
  off(); off(); q.emit('a', 0); q.flush();
  assert.equal(n, 1);
});
test('một người nghe lỗi không chặn người khác, kể cả khi onError cũng lỗi', () => {
  const { q, errors } = make();
  let ran = 0;
  q.on('a', () => { throw new Error('x') });
  q.on('a', () => { ran++ });
  q.emit('a', 0); q.flush();
  assert.equal(ran, 1); assert.equal(errors.length, 1);
  const bad = new EventQueue<M>(() => { throw new Error('y') });
  bad.on('a', () => { throw new Error('x') }); bad.on('a', () => { ran++ });
  bad.emit('a', 0); bad.flush();
  assert.equal(ran, 2);
});
test('emitAll đưa sự kiện của luật vào hàng đợi', () => {
  const q = new EventQueue(() => {}), got: number[] = [];
  q.on('round-start', d => got.push(d.round));
  emitAll(q, [{ type: 'round-start', data: { round: 3 } }]); q.flush();
  assert.deepEqual(got, [3]);
});
