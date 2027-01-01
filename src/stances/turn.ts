/* ───── Whose turn is it ─────
   One button per move, so the hands take turns: left, right, left. Pure, tested in turn.test.ts */
export type Side = 0 | 1; // L, Rt in ui/actions.ts
export interface Turn { next: Side; at: number }
export const REST = 1; // seconds without a punch before the turn goes back to the left hand
/** load: how busy each hand is. 0 it can punch now, 1 it is punching, 2 it also has a punch waiting. now in seconds.
    want: this hand must do it (a tap on one side of the bag) */
export function takeHand(t: Turn, load: readonly [number, number], now: number, want?: Side): Side {
  let i: Side = want ?? (now - t.at > REST ? 0 : t.next);
  const other: Side = i ? 0 : 1;
  if (want === undefined && load[other] < load[i]) i = other;
  t.next = i ? 0 : 1; t.at = now;
  return i;
}
