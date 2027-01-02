/* ───── Fight rules ─────
   Pure: no drawing, no sound, no clock reads. reduce(state, action, rng) returns the new state and the events.
   Every attack is quick ('fast'), heavy or a grab, and each has a right answer:
     boss attacks   quick: parry, or guard at a small price. Heavy: only a perfect parry, a press a little off is just a guard, which costs a lot of stamina; a dodge does not help, it follows the player. Grab: only a dodge works. A dodge takes no posture and leaves the player open for a moment
     boss winds up  a quick hit late in a heavy wind-up interrupts it
     boss guards    heavy pushes the guard open; quick hits bounce off, and too many of them get a fast counterattack
   Not done yet: elements. That field is only carried along. */
import type { AttackType, Beat, CombatEvent, Hit, HitResolved, Side } from './events.ts';

/** st: stamina lost when guarding it, post: posture the boss loses when it is parried, tell: how long its tell comes before impact, TUNING.tell if left out */
export interface AttackDef { type: AttackType; wind: number; strike: number; dmg: number; st: number; post: number; tell?: number }
export type AttackId = 'jab' | 'hook' | 'slam' | 'grab';
type BeatDef = AttackId | readonly [AttackId, number]; // [attack, its own wind-up]

export const TUNING = {
  hp: 420, my: 100, stMax: 100,
  tell: 0.27, // how long the tell comes before impact
  early: 0.17, perfect: 0.075, late: 0.055, perfectAt: 0.01, // parry window; perfectAt: center of the perfect parry
  perfectHeavy: 0.06, // the same for a heavy attack, where nothing but a perfect parry works: 0.12 seconds in all
  spam: 0.26, guardHold: 0.15, punchDrops: 0.3, // punchDrops: after a punch the held guard is down this long. Pressing guard again brings it up at once, mashing it does not
  dodge: {
    evade: 0.30, recover: 0.15, // out of reach, then back in place but not able to guard yet
    perfect: 0.09, perfectAt: 0.02, // perfect dodge, measured like the perfect parry
    st: 22, hype: 4, perfectHype: 18,
    rest: 0.62, perfectRest: 0.95, grabRest: 1, perfectGrabRest: 1.6, // flank open afterwards
  },
  attacks: {
    jab: { type: 'fast', wind: 0.52, strike: 0.11, dmg: 9, st: 6, post: 15 },
    hook: { type: 'heavy', wind: 0.62, strike: 0.15, dmg: 14, st: 26, post: 20 },
    slam: { type: 'heavy', wind: 0.98, strike: 0.16, dmg: 24, st: 45, post: 30 },
    grab: { type: 'grab', wind: 0.80, strike: 0.16, dmg: 22, st: 0, post: 0, tell: 0.42 },
  } as Record<AttackId, AttackDef>,
  combos: {
    jab: ['jab'], slam: ['slam'], combo: ['jab', ['jab', 0.31], ['hook', 0.44]],
    flurry: ['jab', ['jab', 0.25], ['jab', 0.25], ['slam', 0.70]], feint: [['slam', 1.42]],
    grab: ['grab'], snatch: ['jab', ['grab', 0.60]],
  } as Record<string, readonly BeatDef[]>,
  teach: ['jab', 'jab', 'slam', 'combo'], pool1: ['jab', 'slam', 'combo', 'combo'], pool2: ['combo', 'flurry', 'slam', 'feint', 'grab', 'snatch', 'snatch'],
  grab: { after: 3, from: 3 }, // phase 1 has no grab until the player has parried `after` times; then the first one comes as attack number `from` (counted from 0) or later. Phase 2 opens with one if it has not been seen yet
  repeat: 0.7, // if it repeats the combo just used, redraw with this probability
  speed: { phase2: 1.14, round: 0.06, rounds: 5 },
  rest: { parry: 0.95, perfect: 1.25, block: 0.62, hurt: 0.5 }, // flank open after a combo
  wait: { land: 1.1, again: 1, stag: 0.8, guard: 0.12, rage: 0.5, idle: [0.45, 1] as const, idlePhase2: 0.65 },
  parry: { hype: 13, perfectHype: 24, st: 18, perfectSt: 40, perfectPost: 1.7, maxHype: 99 },
  block: { chip: { fast: 0.06, heavy: 0.2, grab: 1 } as Record<AttackType, number>, stun: 1, tiredHype: 0.6 }, // chip: part of the damage that still gets through a guard
  hurt: { stunned: 1.3, hype: 0.45, post: 12 },
  stagger: { at: 100, time: 3, hype: 15 },
  interrupt: { window: 0.5, mult: 1.35, post: 8, hype: 6, rest: 0.75 }, // window: how long before the swing of a heavy attack a quick hit stops it
  guard: { // the boss guarding. at: in phase 2 it guards once it has made this many attacks, one guard for each number
    at: [2, 7] as readonly number[], time: 1.5, chip: 0.1, patience: 2, counter: 0.36, // patience: quick hits it takes before the counterattack, whose wind-up is `counter`
    breakRest: 0.8, breakPost: 4, // pushed open by a heavy hit
  },
  punch: {
    dmg: 2.1, heavy: 1.25, mult: { stag: 2.3, open: 1.35, other: 0.42 }, // heavy: heavy hits hurt this much more
    post: 2.6, lightPost: 1.1, openPost: 1.5,
    hype: 0.5, stagHype: 1.6, cap: 70, stagCap: 99,
  },
  phase2At: 0.5,
  rage: { roarAt: 0.95, end: 2 },
  decay: { hypeAfter: 2.5, hype: 4, postAfter: 2, post: 3.5 },
  regen: { idle: 25, guard: 7, pause: 0.8 }, // stamina per second. pause: none comes back for this long after a block or a dodge, or the bar would always be full again before the next attack
  finishHype: 100, rageFull: 100,
  loseRestartAfter: 0.5,
  combo: { window: 1.4, rage: 3.2, perHit: 0.09, cap: 20 }, // training mode
};

export type Status = 'drop' | 'idle' | 'atk' | 'guard' | 'open' | 'stag' | 'rage' | 'finish' | 'fin' | 'lose';
export interface SeqBeat { move: AttackId; wind: number; side: Side }

export interface DuelState {
  status: Status; t: number; wait: number; clk: number;
  phase: number; round: number; hp: number; post: number; my: number; st: number; hype: number;
  seq: readonly SeqBeat[]; bi: number; bt: number; side: Side; n: number; last: string;
  told: boolean; swung: boolean; roared: boolean;
  hit: { move: AttackId; side: Side; at: number } | null; // the blow that has landed, still waiting for a late press
  press: number; used: number; spam: boolean; guard: boolean; hold: number; stun: number; quiet: number;
  parries: number;
  punched: number; // clk when the player last threw a punch
  dodge: number;  // clk when the last dodge began
  spent: number;  // clk when stamina was last spent
  made: number;   // attacks made in this phase
  grabs: number; guards: number; // made in this round
  poked: number;  // quick hits that bounced off the guard it is holding now
}

export type Action =
  | { type: 'tick'; dt: number; raw: number; busy?: boolean } // dt: scene time, raw: real time, busy: a finisher is playing or the opponent is being dropped in
  | { type: 'guard'; down: boolean; offset?: number; busy?: boolean } // offset: scene time elapsed since the previous tick
  | { type: 'dodge'; offset?: number; busy?: boolean }
  | { type: 'player-hit'; hit: Hit; busy?: boolean } // hit.power: force, hit.type: quick or heavy
  | { type: 'punch-pressed' }
  | { type: 'land' };

export type Rng = () => number; // [0,1)
export interface Step { state: DuelState; events: CombatEvent[] }

const fresh = () => ({
  status: 'drop' as Status, t: 0, phase: 1, hp: TUNING.hp, post: 0, my: TUNING.my, st: TUNING.stMax, hype: 0,
  seq: [] as readonly SeqBeat[], hit: null, press: -9, used: -9, stun: 0, punched: -9, dodge: -9, spent: -9, made: 0, grabs: 0, guards: 0, poked: 0,
});

export const createDuel = (): DuelState => ({
  ...fresh(), wait: 1, clk: 0, round: 0, bi: 0, bt: 0, side: 1, n: 0, last: '',
  told: false, swung: false, roared: false, spam: false, guard: false, hold: 0, quiet: 0, parries: 0,
});

export const speedOf = (s: DuelState): number =>
  (s.phase > 1 ? TUNING.speed.phase2 : 1) * (1 + Math.min(s.round, TUNING.speed.rounds) * TUNING.speed.round);

/** Leaning away right now: nothing reaches the player, and the player cannot punch */
export const evading = (s: DuelState): boolean => s.clk - s.dodge < TUNING.dodge.evade;
/** From the dodge until the player can guard again */
export const offBalance = (s: DuelState): boolean => s.clk - s.dodge < TUNING.dodge.evade + TUNING.dodge.recover;
/** The guard is up and in place, so it stops a quick or heavy attack */
export const guarding = (s: DuelState): boolean => (s.guard || s.hold > 0) && !offBalance(s) && (s.press > s.punched && !s.spam || s.clk - s.punched >= TUNING.punchDrops);
export const tellOf = (move: AttackId): number => TUNING.attacks[move].tell ?? TUNING.tell;

/** While down, exhausted, dodging, or awaiting the finishing blow you cannot punch */
export const canPunch = (s: DuelState): boolean => !(s.status === 'lose' || s.stun > 0 || s.status === 'finish' || evading(s));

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

const isGrab = (combo: string) => combo === 'grab' || combo === 'snatch';

function attack(s: DuelState, rng: Rng, out: Out) {
  const G = TUNING.grab, pool = s.phase > 1 ? TUNING.pool2 : s.grabs ? [...TUNING.pool1, 'grab'] : TUNING.pool1;
  let m: string;
  if (s.n < TUNING.teach.length && !s.round) m = TUNING.teach[s.n];
  else if (!s.grabs && (s.phase > 1 || s.parries >= G.after && s.made >= G.from)) m = 'grab';
  else for (let i = 0; ; i++) {
    m = pool[rng() * pool.length | 0];
    if (i > 7 || !(isGrab(m) && isGrab(s.last)) && !(m === s.last && rng() < TUNING.repeat)) break;
  }
  s.n++; s.made++; s.last = m; if (isGrab(m)) s.grabs++;
  swingInto(s, TUNING.combos[m], rng, out);
}

function swingInto(s: DuelState, combo: readonly BeatDef[], rng: Rng, out: Out) {
  s.seq = combo.map(d => {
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

/** Nothing to do right now: attack, or in phase 2 guard first */
function decide(s: DuelState, rng: Rng, out: Out) {
  const at = TUNING.guard.at[s.guards];
  if (s.phase === 1 || at === undefined || s.made < at) { attack(s, rng, out); return }
  s.guards++; s.poked = 0; go(s, 'guard'); s.wait = TUNING.guard.time;
  out.push({ type: 'guard-up', data: {} });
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
function bossHit(move: AttackId, side: Side, r: Pick<HitResolved, 'result' | 'damage' | 'posture' | 'kill' | 'perfect' | 'missed' | 'through' | 'chased'>): CombatEvent {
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

function block(s: DuelState, move: AttackId, side: Side, out: Out, missed?: 'early' | 'late') {
  const K = TUNING.attacks[move], chip = K.dmg * TUNING.block.chip[K.type];
  s.st -= K.st; s.spent = s.clk; s.my -= chip;
  out.push(bossHit(move, side, { result: 'blocked', damage: chip, posture: 0, kill: s.my <= 0, ...missed ? { missed } : {} }));
  if (s.st <= 0) {
    s.st = 0; s.stun = TUNING.block.stun; s.guard = false; s.hold = 0; s.hype *= TUNING.block.tiredHype;
    out.push({ type: 'tired', data: {} });
  }
  if (s.my <= 0) lose(s, out); else next(s, TUNING.rest.block, out);
}

/** The player leaned out of the way. The dodge that just worked is used up: a perfect one lets the player act again at once */
function dodged(s: DuelState, move: AttackId, side: Side, perfect: boolean, out: Out) {
  const D = TUNING.dodge, grab = TUNING.attacks[move].type === 'grab';
  s.hype = Math.min(TUNING.parry.maxHype, s.hype + (perfect ? D.perfectHype : D.hype)); s.quiet = 0;
  if (perfect) s.dodge = -9;
  out.push(bossHit(move, side, { result: 'dodged', damage: 0, posture: 0, kill: false, perfect }), { type: 'hype', data: { level: perfect ? 3 : 2 } });
  next(s, grab ? perfect ? D.perfectGrabRest : D.grabRest : perfect ? D.perfectRest : D.rest, out);
}

/** wrong: the player did something, but it is no answer to this attack. 'through': guarded a grab, 'chased': dodged a heavy attack */
function hurt(s: DuelState, move: AttackId, side: Side, out: Out, wrong?: 'through' | 'chased' | false) {
  const dmg = TUNING.attacks[move].dmg * (s.stun > 0 ? TUNING.hurt.stunned : 1), post = Math.max(0, s.post - TUNING.hurt.post);
  const posture = post - s.post;
  s.my -= dmg; s.hype *= TUNING.hurt.hype; s.quiet = 0; s.post = post;
  out.push(bossHit(move, side, { result: 'hit', damage: dmg, posture, kill: s.my <= 0, ...wrong ? { [wrong]: true } : {} }));
  if (s.my <= 0) lose(s, out); else next(s, TUNING.rest.hurt, out);
}

/** Contact: dodge, parry, guard or get hit. over: the grace period for a late press has passed */
function resolve(s: DuelState, over: boolean, out: Out) {
  const { move, side, at } = s.hit!, d = at - s.press, D = TUNING.dodge, away = at - s.dodge; // positive d, away: pressed early
  const heavy = TUNING.attacks[move].type === 'heavy', leaned = away <= D.evade && away >= -TUNING.late;
  if (leaned && !heavy) { s.hit = null; dodged(s, move, side, Math.abs(away - D.perfectAt) <= D.perfect, out); return }
  if (TUNING.attacks[move].type === 'grab') { // the hands come around any guard
    if (over) { s.hit = null; hurt(s, move, side, out, (s.guard || s.hold > 0 || d <= TUNING.early) && 'through') }
    return;
  }
  if (!s.spam && s.press !== s.used && d <= TUNING.early && d >= -TUNING.late) {
    s.used = s.press; s.hit = null;
    const off = d - TUNING.perfectAt, perfect = Math.abs(off) <= (heavy ? TUNING.perfectHeavy : TUNING.perfect);
    if (perfect || !heavy) parry(s, move, side, perfect, out); else block(s, move, side, out, off > 0 ? 'early' : 'late');
    return;
  }
  if (guarding(s)) { s.hit = null; block(s, move, side, out); return }
  if (over) { s.hit = null; hurt(s, move, side, out, leaned && 'chased') }
}

function stepAttack(s: DuelState, dt: number, out: Out) {
  const b = s.seq[s.bi], K = TUNING.attacks[b.move], end = b.wind + K.strike, sp = speedOf(s);
  s.bt += dt * sp;
  if (!s.told && s.bt >= end - tellOf(b.move) * sp) { s.told = true; out.push({ type: 'tell', data: beatInfo(s) }) }
  if (s.bt < b.wind) return;
  if (!s.swung) { s.swung = true; out.push({ type: 'swing', data: beatInfo(s) }) }
  const p = (s.bt - b.wind) / K.strike;
  if (p >= 1 && !s.hit) { s.hit = { move: b.move, side: b.side, at: s.clk }; resolve(s, false, out) }
  else if (s.hit && s.clk - s.hit.at >= TUNING.late) resolve(s, true, out);
}

/** No health left: it waits for the finishing blow */
function down(s: DuelState, out: Out) {
  s.hp = 0; s.hit = null; go(s, 'finish'); s.hype = TUNING.finishHype;
  out.push({ type: 'finish-ready', data: {} }, { type: 'hype', data: { level: 5 } });
}
/** Skip the fight: straight to waiting for the finishing blow. The game itself never asks for it, see beaten() in target/target.ts */
export function beaten(state: DuelState): Step { const s: DuelState = { ...state, phase: 2, stun: 0 }, events: Out = []; down(s, events); return { state: s, events } }

/** The player's punch hits the boss */
function playerHit(s: DuelState, hit: Hit, rng: Rng, out: Out) {
  if (s.status === 'rage' || s.status === 'finish' || s.status === 'drop' || s.status === 'lose') return;
  const P = TUNING.punch, G = TUNING.guard, I = TUNING.interrupt, heavy = hit.type === 'heavy', open = s.status === 'open', stag = s.status === 'stag', hp0 = s.hp, post0 = s.post;
  const b = s.seq[s.bi], stopped = s.status === 'atk' && !heavy && !s.swung && TUNING.attacks[b.move].type === 'heavy' && s.bt >= b.wind - I.window;
  const shut = s.status === 'guard', bounced = shut && !heavy, pushed = shut && heavy;
  s.hp -= P.dmg * hit.power * (heavy ? P.heavy : 1) * (bounced ? G.chip : stopped ? I.mult : stag ? P.mult.stag : open ? P.mult.open : P.mult.other);
  s.post += bounced ? 0 : stopped ? I.post : pushed ? G.breakPost : (heavy ? P.post : P.lightPost) * (open ? P.openPost : 1) * (stag ? 0 : 1);
  s.hype = Math.min(stag ? P.stagCap : P.cap, s.hype + (stag ? P.stagHype : P.hype)); // as in the trial version: above 70, a normal punch drops it back to 70
  if (stopped) s.hype = Math.min(P.cap, s.hype + I.hype);
  const half = TUNING.hp * TUNING.phase2At, phase = s.phase === 1 && s.hp <= half, dead = !phase && s.hp <= 0;
  if (phase) s.hp = half;
  const damage = hp0 - Math.max(0, s.hp), posture = s.post - post0;
  out.push({ type: 'hit-resolved', data: { ...hit, result: bounced ? 'blocked' : stopped || pushed ? 'countered' : 'hit', damage, posture, kill: dead } }, { type: 'hype', data: { level: 1 } });
  if (phase) {
    s.phase = 2; s.made = 0; s.post = 0; s.hit = null; go(s, 'rage');
    out.push({ type: 'phase-change', data: { phase: 2 } }, { type: 'hype', data: { level: 4 } });
  } else if (dead) {
    down(s, out);
  } else if (s.post >= TUNING.stagger.at && !stag) breakPosture(s, out);
  else if (stopped) { go(s, 'open'); s.wait = I.rest; out.push({ type: 'interrupt', data: beatInfo(s) }) }
  else if (pushed) { go(s, 'open'); s.wait = G.breakRest; out.push({ type: 'guard-break', data: {} }) }
  else if (bounced && ++s.poked >= G.patience) swingInto(s, [['jab', G.counter]], rng, out);
}

function tick(s: DuelState, dt: number, raw: number, busy: boolean, rng: Rng, out: Out) {
  s.clk += dt; s.t += dt; s.hold = Math.max(0, s.hold - raw); s.stun = Math.max(0, s.stun - dt);
  if (busy) { // a finisher is playing, or the opponent is falling
    if (s.status !== 'fin' && s.status !== 'drop') { go(s, 'fin'); s.guard = false; s.hold = 0 }
    return;
  }
  const sp = speedOf(s), W = TUNING.wait;
  if (s.status === 'atk') stepAttack(s, dt, out);
  else if (s.status === 'idle') { if (s.t >= s.wait) decide(s, rng, out) }
  else if (s.status === 'guard') { if (s.t >= s.wait / sp) { go(s, 'idle'); s.wait = W.guard; out.push({ type: 'guard-down', data: {} }) } }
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
  if (!offBalance(s) && s.clk - s.spent >= TUNING.regen.pause) s.st = Math.min(TUNING.stMax, s.st + (s.guard || s.hold > 0 ? TUNING.regen.guard : TUNING.regen.idle) * dt);
}

export function reduce(state: DuelState, a: Action, rng: Rng): Step {
  const s: DuelState = { ...state }, out: Out = [];
  switch (a.type) {
    case 'tick': tick(s, a.dt, a.raw, !!a.busy, rng, out); break;
    case 'guard':
      if (!a.down) { s.guard = false; break }
      if (s.status === 'lose') { if (s.t > TUNING.loseRestartAfter) restart(s, out); break }
      if (a.busy || s.stun > 0) break;
      if (offBalance(s)) { s.guard = true; break } // held: it goes up as soon as the player is back in place
      {
        const now = s.clk + (a.offset ?? 0);
        s.spam = now - s.press < TUNING.spam && s.used !== s.press;
        s.press = now; s.guard = true; s.hold = TUNING.guardHold;
        if (s.hit) resolve(s, false, out);
      }
      break;
    case 'dodge': {
      if (a.busy || s.stun > 0 || offBalance(s) || s.status === 'lose' || s.status === 'drop' || s.status === 'finish' || s.status === 'fin') break;
      if (s.st < TUNING.dodge.st) { out.push({ type: 'dodge', data: { side: s.side, ok: false } }); break }
      const b = s.status === 'atk' ? s.seq[s.bi] : null, side = (b ? -b.side : s.side) as Side; // away from the fist
      s.st -= TUNING.dodge.st; s.spent = s.clk; s.dodge = s.clk + (a.offset ?? 0); s.hold = 0;
      out.push({ type: 'dodge', data: { side, ok: true } });
      if (s.hit) resolve(s, false, out);
      break;
    }
    case 'player-hit': if (!a.busy) playerHit(s, a.hit, rng, out); break;
    case 'punch-pressed':
      if (s.status === 'lose') { if (s.t > TUNING.loseRestartAfter) restart(s, out) }
      else if (canPunch(s)) s.punched = s.clk;
      break;
    case 'land': // the opponent just touched down: after a finisher, move to the next round
      if (s.status === 'fin') s.round++;
      reset(s); go(s, 'idle'); s.wait = TUNING.wait.land;
      out.push({ type: 'round-start', data: { round: s.round } });
      break;
  }
  return { state: s, events: out };
}
