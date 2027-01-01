import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNING, canPunch, countHit, createDuel, finisherGate, reduce, speedOf, trainingRage } from './rules.ts';
import type { Action, DuelState } from './rules.ts';
import type { CombatEvent, Hit, HitResolved } from './events.ts';

const rng = () => 0.5;
const run = (s: DuelState, a: Action, r = rng) => reduce(s, a, r);
const tick = (s: DuelState, dt: number, busy = false) => run(s, { type: 'tick', dt, raw: dt, busy });
const duel = (o: Partial<DuelState> = {}): DuelState => ({ ...createDuel(), status: 'idle', ...o });
const types = (e: CombatEvent[]) => e.map(x => x.type);
const resolved = (e: CombatEvent[]) => e.find(x => x.type === 'hit-resolved')?.data as HitResolved | undefined;
const punch = (power = 1): Hit => ({ move: 'straight', by: 'player', type: 'fast', at: [0, 0, 0], dir: [0, 0, -1], power, effect: 'blunt' });
const hitBoss = (s: DuelState, power = 1, speed = 3.5) => run(s, { type: 'player-hit', hit: punch(power), speed });
/** đòn đã chạm tại clk=10, đang chờ bấm trễ */
const pending = (o: Partial<DuelState> = {}, move: 'jab' | 'hook' | 'slam' = 'jab') => duel({
  status: 'atk', clk: 10, seq: [{ move, wind: 0.5, side: 1 }], bt: 2, told: true, swung: true, hit: { move, side: 1, at: 10 }, ...o,
});
const guardAt = (s: DuelState, t: number) => run(s, { type: 'guard', down: true, offset: t - s.clk });

test('parry: trong và ngoài hai mép cửa sổ', () => {
  const at = (early: number) => resolved(guardAt(pending(), 10 - early).events)!;
  assert.equal(at(TUNING.early - 1e-6).result, 'parried');
  assert.equal(at(TUNING.early + 1e-6).result, 'blocked');
  assert.equal(at(-TUNING.late + 1e-6).result, 'parried');
  assert.equal(at(-TUNING.late - 1e-6).result, 'blocked');
});
test('parry chuẩn: trong và ngoài ±perfect quanh perfectAt', () => {
  const at = (early: number) => resolved(guardAt(pending(), 10 - early).events)!.perfect;
  assert.equal(at(TUNING.perfectAt + TUNING.perfect - 1e-6), true);
  assert.equal(at(TUNING.perfectAt + TUNING.perfect + 1e-6), false);
  assert.equal(at(TUNING.perfectAt), true);
});
test('parry thường và chuẩn: hype, thể lực, thanh thế, nghỉ', () => {
  const a = guardAt(pending({ st: 50, quiet: 3 }), 9.85), b = guardAt(pending({ st: 50 }), 10);
  assert.deepEqual([a.state.hype, a.state.st, a.state.post, a.state.wait, a.state.quiet, a.state.status], [13, 68, 15, 0.95, 0, 'open']);
  assert.deepEqual([b.state.hype, b.state.st, b.state.post, b.state.wait], [24, 90, 25.5, 1.25]);
});
test('bấm dồn thì chỉ là đỡ; cách đủ lâu hoặc cú trước đã parry thì vẫn parry', () => {
  const r = (press: number, used: number) => resolved(guardAt(pending({ press, used }), 10).events)!.result;
  assert.equal(r(10 - TUNING.spam + 0.001, -9), 'blocked');
  assert.equal(r(10 - TUNING.spam - 0.001, -9), 'parried');
  assert.equal(r(9.9, 9.9), 'parried');
});
test('không bấm: chờ hết late rồi mới dính', () => {
  let r = tick(pending(), TUNING.late - 0.001);
  assert.equal(resolved(r.events), undefined);
  r = tick(r.state, 0.002);
  assert.equal(resolved(r.events)!.result, 'hit');
  assert.equal(r.state.my, 91);
  assert.equal(r.state.hit, null);
});
test('giữ đỡ từ trước là đỡ: mất thể lực và một chút máu', () => {
  const r = tick(pending({ guard: true, press: 5, used: -9, hit: null, bt: 0.62 }), 0.02);
  assert.equal(resolved(r.events)!.result, 'blocked');
  assert.equal(r.state.st, 88 + TUNING.regen.guard * 0.02);
  assert.equal(r.state.my, 100 - 9 * 0.15);
});
test('thể lực vừa cạn: hết sức, choáng, tụt hype; còn dư một chút thì không', () => {
  const at = (st: number) => tick(pending({ st, hype: 50, guard: true, press: 1, hit: null, bt: 0.62 }), 0);
  const a = at(12), b = at(12.01);
  assert.ok(types(a.events).includes('tired'));
  assert.deepEqual([a.state.st, a.state.stun, a.state.guard, a.state.hype], [0, 1, false, 30]);
  assert.equal(canPunch(a.state), false);
  assert.ok(!types(b.events).includes('tired'));
  assert.equal(b.state.stun, 0);
});
test('đang choáng: không đỡ được, dính đòn đau hơn', () => {
  const s = pending({ stun: 0.5, post: 5 });
  assert.equal(guardAt(s, 10).state.guard, false);
  const r = tick(s, TUNING.late + 0.001);
  assert.equal(r.state.my, 100 - 9 * 1.3);
  assert.equal(r.state.post, 0);
  assert.equal(resolved(r.events)!.posture, -5);
});
test('thanh thế đầy đúng 100 thì phá thế, thiếu một chút thì không', () => {
  const at = (post: number) => guardAt(pending({ post }), 9.85);
  const a = at(85), b = at(84.999);
  assert.deepEqual([a.state.status, a.state.post, a.state.hype, a.state.wait], ['stag', 0, 28, 3]);
  assert.ok(types(a.events).includes('posture-break'));
  assert.equal(b.state.status, 'open');
  const c = hitBoss(duel({ post: 100 - 1.1 }));
  assert.equal(c.state.status, 'stag');
});
test('đấm theo trạng thái và độ nặng', () => {
  const f = (status: DuelState['status'], speed: number) => {
    const s = hitBoss(duel({ status }), 1, speed).state;
    return [+(420 - s.hp).toFixed(6), +s.post.toFixed(6), s.hype];
  };
  assert.deepEqual(f('idle', 3.5), [1.26, 1.1, 0.5]);
  assert.deepEqual(f('open', 4.7), [4.05, 3.9, 0.5]);
  assert.deepEqual(f('stag', 4.7), [6.9, 0, 1.6]);
  assert.deepEqual(f('atk', 4.5), [1.26, 1.1, 0.5]);
  for (const status of ['rage', 'finish', 'drop', 'lose'] as const) assert.equal(hitBoss(duel({ status })).events.length, 0);
  assert.equal(hitBoss(duel({ hype: 90 })).state.hype, 70);
});
test('đòn đủ giết trong giai đoạn 1 chỉ đổi giai đoạn; lúc đổi không đánh được; sau đó mới giết được', () => {
  const a = hitBoss(duel({ hp: 211 }), 1000);
  assert.deepEqual([a.state.status, a.state.phase, a.state.hp, a.state.post], ['rage', 2, 210, 0]);
  assert.equal(resolved(a.events)!.kill, false);
  assert.equal(resolved(a.events)!.damage, 1);
  assert.equal(hitBoss(a.state, 1000).state.hp, 210);
  const b = hitBoss({ ...a.state, status: 'open' }, 1000);
  assert.deepEqual([b.state.status, b.state.hp, b.state.hype], ['finish', 0, 100]);
  assert.equal(resolved(b.events)!.kill, true);
  assert.equal(resolved(b.events)!.damage, 210);
  assert.equal(canPunch(b.state), false);
});
test('đổi giai đoạn: gầm một lần ở .95 giây, hết sau 2 giây', () => {
  let s = duel({ status: 'rage', phase: 2, t: 0 }), roars = 0;
  for (let i = 0; i < 21; i++) { const r = tick(s, 0.1); s = r.state; roars += types(r.events).filter(t => t === 'roar').length }
  assert.deepEqual([roars, s.status, s.wait, s.roared], [1, 'idle', 0.5, false]);
});
test('chuỗi dạy, chớp báo trước lúc chạm, đổi bên giữa các nhịp', () => {
  let r = tick(duel({ wait: 0 }), 0.01);
  assert.deepEqual(types(r.events), ['beat-start']);
  assert.equal(r.state.last, 'jab');
  let tellAt = 0, n = 0;
  for (; !resolved(r.events); n++) { r = tick(r.state, 0.01); if (types(r.events).includes('tell')) tellAt = r.state.bt }
  assert.ok(Math.abs(tellAt - (0.52 + 0.11 - TUNING.tell)) < 0.011);
  assert.equal(r.state.status, 'open');
  const combo = tick(duel({ wait: 0, n: 3 }), 0.01).state;
  assert.deepEqual(combo.seq.map(b => [b.move, b.wind]), [['jab', 0.52], ['jab', 0.31], ['hook', 0.44]]);
  const second = tick({ ...combo, hit: { move: 'jab', side: 1, at: -1 }, bt: 1 }, 0).state;
  assert.equal(second.bi, 1);
  assert.equal(second.seq[1].side, -second.seq[0].side);
});
test('phá thế bằng cú đấm khi đòn đang chờ: s.hit còn lại như bản thử', () => {
  assert.notEqual(hitBoss(pending({ post: 99 })).state.hit, null);
});
test('tốc độ, suy giảm khi im ắng, hồi thể lực', () => {
  assert.equal(speedOf(duel({ phase: 2, round: 9 })), 1.14 * 1.3);
  const q = tick(duel({ quiet: 3, hype: 10, post: 10, st: 50, wait: 99 }), 0.5).state;
  assert.deepEqual([q.hype, q.post, q.st], [8, 8.25, 65]);
  const g = tick(duel({ quiet: 0, hype: 10, guard: true, st: 99, wait: 99 }), 0.5).state;
  assert.deepEqual([g.hype, g.st], [10, 100]);
});
test('thua: bấm sau .5 giây mới đánh lại', () => {
  const lost = tick(pending({ my: 5 }), TUNING.late + 0.001).state;
  assert.deepEqual([lost.status, lost.my], ['lose', 0]);
  assert.equal(run(lost, { type: 'punch-pressed' }).state.status, 'lose');
  for (const a of [{ type: 'punch-pressed' }, { type: 'guard', down: true }] as Action[]) {
    const s = run({ ...lost, t: 0.51, round: 2 }, a).state;
    assert.deepEqual([s.status, s.round, s.my, s.wait, s.guard], ['idle', 0, 100, 1, false]);
  }
});
test('kết liễu, diễn finisher, đối thủ mới chạm đất thì sang hiệp', () => {
  const fin = duel({ status: 'finish', hype: 100, hp: 0, phase: 2 });
  assert.equal(finisherGate(100, fin), 'ok');
  assert.equal(finisherGate(100, duel()), 'not-finish');
  assert.equal(finisherGate(99, null), 'rage-low');
  const busy = tick(fin, 0.1, true).state;
  assert.equal(busy.status, 'fin');
  const r = run(busy, { type: 'land' });
  assert.deepEqual([r.state.status, r.state.round, r.state.hp, r.state.phase, r.state.wait], ['idle', 1, 420, 1, 1.1]);
  assert.equal(run(createDuel(), { type: 'land' }).state.round, 0);
});
test('không sửa state cũ', () => {
  const s = pending(), copy = structuredClone(s);
  guardAt(s, 10); tick(s, 1); hitBoss(s);
  assert.deepEqual(s, copy);
});
test('luyện tập: combo trong 1.4 giây, thanh nộ có trần', () => {
  let c = countHit({ hits: 0, combo: 0, best: 0, last: -9 }, 0);
  c = countHit(c, 1.39); assert.equal(c.combo, 2);
  c = countHit(c, 2.8); assert.deepEqual([c.combo, c.best, c.hits], [1, 2, 3]);
  assert.equal(trainingRage(0, 30), 5);
  assert.equal(trainingRage(99, 1), 100);
});
