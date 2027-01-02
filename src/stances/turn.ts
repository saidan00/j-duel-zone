/* ───── Whose turn is it ─────
   One button per move, so the hands take turns: left, right, left. On an upright phone one button covers several moves, so those take turns too, and the hands change at random.
   Pure, tested in turn.test.ts */
export type Side = 0 | 1; // L, Rt in ui/actions.ts
export interface Turn { next: Side; at: number; last?: Side; more?: number } // last, more: the hand of the run going on and how many punches it still has
export const REST = 1; // seconds without a punch before the turn goes back to the left hand
export const RUN = 3; // with random hands: the most punches in a row from one hand
/** load: how busy each hand is. 0 it can punch now, 1 it is punching, 2 it also has a punch waiting. now in seconds.
    want: this hand must do it (a tap on one side of the bag).
    random: the same hand throws 1 to RUN punches in a row before the other takes over. A busy hand still passes to the other one, so nothing gets slower */
export function takeHand(t: Turn, load: readonly [number, number], now: number, want?: Side, random?: () => number): Side {
  const rested = now - t.at > REST;
  let i: Side = want ?? (rested ? 0 : t.next);
  const other: Side = i ? 0 : 1;
  if (want === undefined && load[other] < load[i]) i = other;
  t.more = !random ? 0 : rested || i !== t.last || !t.more ? Math.floor(random() * RUN) : t.more - 1;
  t.last = i; t.next = t.more ? i : i ? 0 : 1; t.at = now;
  return i;
}
export interface MoveTurn { n: number; at: number }
/** One button, several moves: which of `count` comes now. They take turns, and start over after a rest */
export function takeMove(t: MoveTurn, count: number, now: number): number {
  t.n = now - t.at > REST ? 0 : (t.n + 1) % count; t.at = now;
  return t.n;
}
