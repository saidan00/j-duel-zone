/* ───── Fight rules, split from the trial version (src/bosses/wooden/duel.ts) ─────
   Pure: no drawing, no sound, no clock reads. reduce(state, action, rng) returns the new state and the events.
   Not done yet: attack type counters, dodge, grab attacks, elements. The type and element fields are only carried along, they do not change results yet. */
import type { AttackType, Beat, CombatEvent, Hit, HitResolved, Side } from './events.ts';

export interface AttackDef { type: AttackType; wind: number; strike: number; dmg: number; st: number; post: number }
export type AttackId = 'jab' | 'hook' | 'slam';
type BeatDef = AttackId | readonly [AttackId, number]; // [attack, its own wind-up]

export const TUNING = {
  hp: 420, my: 100, stMax: 100,
  tell: 0.27, // how long the tell comes before impact
  early: 0.17, perfect: 0.075, late: 0.055, perfectAt: 0.01, // parry window; perfectAt: center of the perfect parry
  spam: 0.26, guardHold: 0.15,
  attacks: {
    jab: { type: 'fast', wind: 0.52, strike: 0.11, dmg: 9, st: 12, post: 15 },
    hook: { type: 'heavy', wind: 0.62, strike: 0.15, dmg: 14, st: 20, post: 20 },
    slam: { type: 'heavy', wind: 0.98, strike: 0.16, dmg: 24, st: 38, post: 30 },
  } as Record<AttackId, AttackDef>,
  combos: {
    jab: ['jab'], slam: ['slam'], combo: ['jab', ['jab', 0.31], ['hook', 0.44]],
    flurry: ['jab', ['jab', 0.25], ['jab', 0.25], ['slam', 0.70]], feint: [['slam', 1.42]],
  } as Record<string, readonly BeatDef[]>,
  teach: ['jab', 'jab', 'slam', 'combo'], pool1: ['jab', 'slam', 'combo', 'combo'], pool2: ['combo', 'flurry', 'flurry', 'slam', 'feint'],
  repeat: 0.7, // if it repeats the combo just used, redraw with this probability
  speed: { phase2: 1.14, round: 0.06, rounds: 5 },
  rest: { parry: 0.95, perfect: 1.25, block: 0.62, hurt: 0.5 }, // flank open after a combo
  wait: { land: 1.1, again: 1, stag: 0.8, rage: 0.5, idle: [0.45, 1] as const, idlePhase2: 0.65 },
  parry: { hype: 13, perfectHype: 24, st: 18, perfectSt: 40, perfectPost: 1.7, maxHype: 99 },
  block: { chip: 0.15, stun: 1, tiredHype: 0.6 },
  hurt: { stunned: 1.3, hype: 0.45, post: 12 },
  stagger: { at: 100, time: 3, hype: 15 },
  punch: {
    dmg: 3, mult: { stag: 2.3, open: 1.35, other: 0.42 },
    heavyAbove: 4.5, post: 2.6, lightPost: 1.1, openPost: 1.5, // heavyAbove is compared with the punch's K.V
    hype: 0.5, stagHype: 1.6, cap: 70, stagCap: 99,
  },
  phase2At: 0.5,
  rage: { roarAt: 0.95, end: 2 },
  decay: { hypeAfter: 2.5, hype: 4, postAfter: 2, post: 3.5 },
  regen: { idle: 30, guard: 7 },
  finishHype: 100, rageFull: 100,
  loseRestartAfter: 0.5,
  combo: { window: 1.4, rage: 3.2, perHit: 0.09, cap: 20 }, // training mode
};

export type Status = 'drop' | 'idle' | 'atk' | 'open' | 'stag' | 'rage' | 'finish' | 'fin' | 'lose';
export interface SeqBeat { move: AttackId; wind: number; side: Side }

export interface DuelState {
  status: Status; t: number; wait: number; clk: number;
  phase: number; round: number; hp: number; post: number; my: number; st: number; hype: number;
  seq: readonly SeqBeat[]; bi: number; bt: number; side: Side; n: number; last: string;
  told: boolean; swung: boolean; roared: boolean;
  hit: { move: AttackId; side: Side; at: number } | null; // the blow that has landed, still waiting for a late press
  press: number; used: number; spam: boolean; guard: boolean; hold: number; stun: number; quiet: number;
  parries: number;
}

export type Action =
  | { type: 'tick'; dt: number; raw: number; busy?: boolean } // dt: scene time, raw: real time, busy: a finisher is playing or the opponent is being dropped in
  | { type: 'guard'; down: boolean; offset?: number; busy?: boolean } // offset: scene time elapsed since the previous tick
  | { type: 'player-hit'; hit: Hit; speed: number; busy?: boolean } // hit.power: force, speed: the punch's K.V
  | { type: 'punch-pressed' }
  | { type: 'land' };

export type Rng = () => number; // [0,1)
export interface Step { state: DuelState; events: CombatEvent[] }

const fresh = () => ({
  status: 'drop' as Status, t: 0, phase: 1, hp: TUNING.hp, post: 0, my: TUNING.my, st: TUNING.stMax, hype: 0,
  seq: [] as readonly SeqBeat[], hit: null, press: -9, used: -9, stun: 0,
});

export const createDuel = (): DuelState => ({
  ...fresh(), wait: 1, clk: 0, round: 0, bi: 0, bt: 0, side: 1, n: 0, last: '',
  told: false, swung: false, roared: false, spam: false, guard: false, hold: 0, quiet: 0, parries: 0,
});

export const speedOf = (s: DuelState): number =>
  (s.phase > 1 ? TUNING.speed.phase2 : 1) * (1 + Math.min(s.round, TUNING.speed.rounds) * TUNING.speed.round);

/** While down, exhausted, or awaiting the finishing blow you cannot punch */
export const canPunch = (s: DuelState): boolean => !(s.status === 'lose' || s.stun > 0 || s.status === 'finish');

/** Press the finisher button. duel = null is training mode */
export function finisherGate(rage: number, duel: DuelState | null): 'ok' | 'not-finish' | 'rage-low' {
  if (duel && duel.status !== 'finish') return 'not-finish';
  return rage < TUNING.rageFull ? 'rage-low' : 'ok';
}

export interface Combo { hits: number; combo: number; best: number; last: number }
/** now is in seconds */
export function countHit(c: Combo, now: number): Combo {
  const combo = now - c.last < TUNING.combo.window ? c.combo + 1 : 1;
  return { hits: c.hits + 1, combo, best: Math.max(c.best, combo), last: now };
}
export const clampRage = (v: number): number => Math.max(0, Math.min(TUNING.rageFull, v));
/** The rage bar rises when punching the bag; mult is the punch's K.rage */
export const trainingRage = (rage: number, combo: number, mult = 1): number =>
  clampRage(rage + (TUNING.combo.rage + Math.min(combo, TUNING.combo.cap) * TUNING.combo.perHit) * mult);

type Out = CombatEvent[];

function go(s: DuelState, status: Status) { s.status = status; s.t = 0 }

function reset(s: DuelState) { Object.assign(s, fresh()) } // n, last, clk, quiet are kept as in the trial version

function restart(s: DuelState, out: Out) {
  s.round = 0; reset(s); go(s, 'idle'); s.wait = TUNING.wait.again;
  out.push({ type: 'round-start', data: { round: 0 } });
}

const beatInfo = (s: DuelState): Beat => {
  const b = s.seq[s.bi];
  return { index: s.bi, move: b.move, type: TUNING.attacks[b.move].type, side: b.side };
};

function beat(s: DuelState, out: Out) {
  const side = s.side;
  s.seq = s.seq.map((b, i) => i === s.bi ? { ...b, side } : b);
  s.side = side === 1 ? -1 : 1; s.bt = 0; s.told = false; s.swung = false;
  out.push({ type: 'beat-start', data: beatInfo(s) });
}

/** Enter beat s.bi right away, without picking an attack. For the tutorial card and tests */
export function startBeat(state: DuelState): Step { const s = { ...state }, events: Out = []; beat(s, events); return { state: s, events } }

function attack(s: DuelState, rng: Rng, out: Out) {
  const pool = s.phase > 1 ? TUNING.pool2 : TUNING.pool1;
  let m: string;
  if (s.n < TUNING.teach.length && !s.round) m = TUNING.teach[s.n];
  else do m = pool[rng() * pool.length | 0]; while (m === s.last && rng() < TUNING.repeat);
  s.n++; s.last = m;
  s.seq = TUNING.combos[m].map(d => {
    const [move, wind] = typeof d === 'string' ? [d, TUNING.attacks[d].wind] : d;
    return { move, wind, side: 1 as Side };
  });
  s.bi = 0; s.side = rng() < 0.5 ? -1 : 1; go(s, 'atk'); beat(s, out);
}

function next(s: DuelState, rest: number, out: Out) {
  if (s.status !== 'atk') return;
  if (++s.bi < s.seq.length) { beat(s, out); return }
  go(s, 'open'); s.wait = rest;
  out.push({ type: 'combo-end', data: { rest } });
}

function breakPosture(s: DuelState, out: Out) {
  go(s, 'stag'); s.post = 0; s.wait = TUNING.stagger.time; s.hype = Math.min(TUNING.parry.maxHype, s.hype + TUNING.stagger.hype);
  // as in the trial version: do not clear the pending s.hit
  out.push({ type: 'posture-break', data: {} }, { type: 'hype', data: { level: 3 } });
}

function lose(s: DuelState, out: Out) {
  s.my = 0; go(s, 'lose'); s.guard = false; s.hold = 0;
  out.push({ type: 'lose', data: {} });
}

/** The boss's attack has landed, becomes HitResolved. at: where the fist touches the player's hand */
function bossHit(move: AttackId, side: Side, r: Pick<HitResolved, 'result' | 'damage' | 'posture' | 'kill' | 'perfect'>): CombatEvent {
  return {
    type: 'hit-resolved',
    data: { move, by: 'boss', type: TUNING.attacks[move].type, at: [side * 0.15, -0.03, 2.66], dir: [0, 0, 1], power: 1, effect: 'blunt', side, ...r },
  };
}

function parry(s: DuelState, move: AttackId, side: Side, perfect: boolean, out: Out) {
  const P = TUNING.parry, K = TUNING.attacks[move];
  const gain = K.post * (perfect ? P.perfectPost : 1);
  s.parries++;
  s.hype = Math.min(P.maxHype, s.hype + (perfect ? P.perfectHype : P.hype)); s.quiet = 0;
  s.st = Math.min(TUNING.stMax, s.st + (perfect ? P.perfectSt : P.st)); s.post += gain;
  const broke = s.post >= TUNING.stagger.at;
  out.push(bossHit(move, side, { result: 'parried', damage: 0, posture: gain, kill: false, perfect }),
    { type: 'hype', data: { level: perfect ? 3 : 2 } });
  if (broke) breakPosture(s, out);
  else next(s, perfect ? TUNING.rest.perfect : TUNING.rest.parry, out);
}

function block(s: DuelState, move: AttackId, side: Side, out: Out) {
  const K = TUNING.attacks[move], chip = K.dmg * TUNING.block.chip;
  s.st -= K.st; s.my -= chip;
  out.push(bossHit(move, side, { result: 'blocked', damage: chip, posture: 0, kill: s.my <= 0 }));
  if (s.st <= 0) {
    s.st = 0; s.stun = TUNING.block.stun; s.guard = false; s.hold = 0; s.hype *= TUNING.block.tiredHype;
    out.push({ type: 'tired', data: {} });
  }
  if (s.my <= 0) lose(s, out); else next(s, TUNING.rest.block, out);
}

function hurt(s: DuelState, move: AttackId, side: Side, out: Out) {
  const dmg = TUNING.attacks[move].dmg * (s.stun > 0 ? TUNING.hurt.stunned : 1), post = Math.max(0, s.post - TUNING.hurt.post);
  const posture = post - s.post;
  s.my -= dmg; s.hype *= TUNING.hurt.hype; s.quiet = 0; s.post = post;
  out.push(bossHit(move, side, { result: 'hit', damage: dmg, posture, kill: s.my <= 0 }));
  if (s.my <= 0) lose(s, out); else next(s, TUNING.rest.hurt, out);
}

/** Contact: parry, guard or get hit. over: the grace period for a late press has passed */
function resolve(s: DuelState, over: boolean, out: Out) {
  const { move, side, at } = s.hit!, d = at - s.press; // positive d: pressed early
  if (!s.spam && s.press !== s.used && d <= TUNING.early && d >= -TUNING.late) {
    s.used = s.press; s.hit = null;
    parry(s, move, side, Math.abs(d - TUNING.perfectAt) <= TUNING.perfect, out); return;
  }
  if (s.guard || s.hold > 0) { s.hit = null; block(s, move, side, out); return }
  if (over) { s.hit = null; hurt(s, move, side, out) }
}

function stepAttack(s: DuelState, dt: number, out: Out) {
  const b = s.seq[s.bi], K = TUNING.attacks[b.move], end = b.wind + K.strike, sp = speedOf(s);
  s.bt += dt * sp;
  if (!s.told && s.bt >= end - TUNING.tell * sp) { s.told = true; out.push({ type: 'tell', data: beatInfo(s) }) }
  if (s.bt < b.wind) return;
  if (!s.swung) { s.swung = true; out.push({ type: 'swing', data: beatInfo(s) }) }
  const p = (s.bt - b.wind) / K.strike;
  if (p >= 1 && !s.hit) { s.hit = { move: b.move, side: b.side, at: s.clk }; resolve(s, false, out) }
  else if (s.hit && s.clk - s.hit.at >= TUNING.late) resolve(s, true, out);
}

/** The player's punch hits the boss */
function playerHit(s: DuelState, hit: Hit, speed: number, out: Out) {
  if (s.status === 'rage' || s.status === 'finish' || s.status === 'drop' || s.status === 'lose') return;
  const P = TUNING.punch, open = s.status === 'open', stag = s.status === 'stag', hp0 = s.hp, post0 = s.post;
  s.hp -= P.dmg * hit.power * (stag ? P.mult.stag : open ? P.mult.open : P.mult.other);
  s.post += (speed > P.heavyAbove ? P.post : P.lightPost) * (open ? P.openPost : 1) * (stag ? 0 : 1);
  s.hype = Math.min(stag ? P.stagCap : P.cap, s.hype + (stag ? P.stagHype : P.hype)); // as in the trial version: above 70, a normal punch drops it back to 70
  const half = TUNING.hp * TUNING.phase2At, phase = s.phase === 1 && s.hp <= half, dead = !phase && s.hp <= 0;
  if (phase) s.hp = half;
  const damage = hp0 - Math.max(0, s.hp), posture = s.post - post0;
  out.push({ type: 'hit-resolved', data: { ...hit, result: 'hit', damage, posture, kill: dead } }, { type: 'hype', data: { level: 1 } });
  if (phase) {
    s.phase = 2; s.post = 0; s.hit = null; go(s, 'rage');
    out.push({ type: 'phase-change', data: { phase: 2 } }, { type: 'hype', data: { level: 4 } });
  } else if (dead) {
    s.hp = 0; s.hit = null; go(s, 'finish'); s.hype = TUNING.finishHype;
    out.push({ type: 'finish-ready', data: {} }, { type: 'hype', data: { level: 5 } });
  } else if (s.post >= TUNING.stagger.at && !stag) breakPosture(s, out);
}

function tick(s: DuelState, dt: number, raw: number, busy: boolean, rng: Rng, out: Out) {
  s.clk += dt; s.t += dt; s.hold = Math.max(0, s.hold - raw); s.stun = Math.max(0, s.stun - dt);
  if (busy) { // a finisher is playing, or the opponent is falling
    if (s.status !== 'fin' && s.status !== 'drop') { go(s, 'fin'); s.guard = false; s.hold = 0 }
    return;
  }
  const sp = speedOf(s), W = TUNING.wait;
  if (s.status === 'atk') stepAttack(s, dt, out);
  else if (s.status === 'idle') { if (s.t >= s.wait) attack(s, rng, out) }
  else if (s.status === 'open') {
    if (s.t >= s.wait / sp) { go(s, 'idle'); s.wait = (W.idle[0] + rng() * (W.idle[1] - W.idle[0])) / sp * (s.phase > 1 ? W.idlePhase2 : 1) }
  }
  else if (s.status === 'stag') { if (s.t >= s.wait) { go(s, 'idle'); s.wait = W.stag } }
  else if (s.status === 'rage') {
    if (s.t >= TUNING.rage.roarAt && !s.roared) { s.roared = true; out.push({ type: 'roar', data: {} }) }
    if (s.t > TUNING.rage.end) { s.roared = false; go(s, 'idle'); s.wait = W.rage }
  }
  if (s.status !== 'rage') s.roared = false;
  const D = TUNING.decay;
  s.quiet += dt;
  if (s.quiet > D.hypeAfter && s.status !== 'finish' && s.status !== 'stag') s.hype = Math.max(0, s.hype - D.hype * dt);
  if (s.quiet > D.postAfter && s.status !== 'stag') s.post = Math.max(0, s.post - D.post * dt);
  s.st = Math.min(TUNING.stMax, s.st + (s.guard || s.hold > 0 ? TUNING.regen.guard : TUNING.regen.idle) * dt);
}

export function reduce(state: DuelState, a: Action, rng: Rng): Step {
  const s: DuelState = { ...state }, out: Out = [];
  switch (a.type) {
    case 'tick': tick(s, a.dt, a.raw, !!a.busy, rng, out); break;
    case 'guard':
      if (!a.down) { s.guard = false; break }
      if (s.status === 'lose') { if (s.t > TUNING.loseRestartAfter) restart(s, out); break }
      if (a.busy || s.stun > 0) break;
      {
        const now = s.clk + (a.offset ?? 0);
        s.spam = now - s.press < TUNING.spam && s.used !== s.press;
        s.press = now; s.guard = true; s.hold = TUNING.guardHold;
        if (s.hit) resolve(s, false, out);
      }
      break;
    case 'player-hit': if (!a.busy) playerHit(s, a.hit, a.speed, out); break;
    case 'punch-pressed': if (s.status === 'lose' && s.t > TUNING.loseRestartAfter) restart(s, out); break;
    case 'land': // the opponent just touched down: after a finisher, move to the next round
      if (s.status === 'fin') s.round++;
      reset(s); go(s, 'idle'); s.wait = TUNING.wait.land;
      out.push({ type: 'round-start', data: { round: s.round } });
      break;
  }
  return { state: s, events: out };
}
