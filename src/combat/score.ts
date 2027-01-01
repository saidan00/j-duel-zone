/* ───── Ranking a boss fight ─────
   Pure: collects what happened to the boss's attacks during one round, then turns it into a rank. What counts, and how much, is all in SCORE */
import type { HitResolved } from './events.ts';

export type Rank = 'S' | 'A' | 'B' | 'C';
export const RANKS: readonly Rank[] = ['S', 'A', 'B', 'C']; // best first

export const SCORE = {
  weight: { defend: 50, health: 30, time: 20 },
  each: { perfect: 1, parried: 0.85, dodged: 0.75, blocked: 0.35, hit: 0 }, // how well one attack was answered
  slowest: 3, // the time part is full up to par and gone at this many times par
  at: { S: 90, A: 70, B: 45 },
};

export interface Tally { perfect: number; parried: number; dodged: number; blocked: number; hit: number; damage: number; time: number }
export const createTally = (): Tally => ({ perfect: 0, parried: 0, dodged: 0, blocked: 0, hit: 0, damage: 0, time: 0 });

/** One of the boss's attacks was answered. Punches by the player are ignored */
export function countAttack(t: Tally, e: Pick<HitResolved, 'by' | 'result' | 'damage' | 'perfect'>): Tally {
  if (e.by !== 'boss' || e.result === 'countered') return t;
  const k = e.result === 'parried' && e.perfect ? 'perfect' : e.result;
  return { ...t, [k]: t[k] + 1, damage: t.damage + e.damage };
}

export interface Result { rank: Rank; points: number; parries: number; perfects: number; attacks: number; health: number; time: number }

/** par: seconds a good player needs; my: the player's health at the start */
export function grade(t: Tally, par: number, my: number): Result {
  const S = SCORE, attacks = t.perfect + t.parried + t.dodged + t.blocked + t.hit;
  const sum = t.perfect * S.each.perfect + t.parried * S.each.parried + t.dodged * S.each.dodged + t.blocked * S.each.blocked;
  const defend = attacks ? sum / attacks : 1, health = Math.max(0, Math.min(1, 1 - t.damage / my));
  const time = Math.max(0, Math.min(1, (S.slowest - t.time / par) / (S.slowest - 1)));
  const points = S.weight.defend * defend + S.weight.health * health + S.weight.time * time;
  const rank = points >= S.at.S ? 'S' : points >= S.at.A ? 'A' : points >= S.at.B ? 'B' : 'C';
  return { rank, points, parries: t.perfect + t.parried, perfects: t.perfect, attacks, health, time: t.time };
}

/** The better of two ranks; either may be missing */
export const better = (a: Rank | undefined, b: Rank | undefined): Rank | undefined =>
  !a ? b : !b ? a : RANKS.indexOf(a) <= RANKS.indexOf(b) ? a : b;
