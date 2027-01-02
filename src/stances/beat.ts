/* ───── The player's rhythm in a fight ─────
   One punch at a time, whichever hand throws it and of whatever kind. A press a moment early is kept and comes out exactly on the beat, an earlier one is lost, so hammering the buttons gives the same steady beat and never a hail of punches.
   The numbers are TUNING.punch.beat. The punching bag does not use this. Pure, tested in beat.test.ts */
import { TUNING } from '../combat/rules.ts';
export type Throw = () => boolean; // throws the punch, false: it could not be thrown
export interface Pace { free: number; kept: Throw | null } // free: when the next punch may start
export const createPace = (): Pace => ({ free: 0, kept: null });

const left = (p: Pace, now: number) => { const s = p.free - now; return s > 1 ? 0 : s }; // further off than any beat: the clock was set back, as the browser tests do

/** A punch button was pressed. now: seconds of the scene, so slow motion slows the beat too */
export function pressPunch(p: Pace, now: number, go: Throw) {
  const s = left(p, now);
  if (s <= 0) start(p, now, go);
  else if (s <= TUNING.punch.beat.early) p.kept = go;
}
/** Every frame: throws the punch that was kept */
export function stepPace(p: Pace, now: number) { if (p.kept && left(p, now) <= 0) start(p, now, p.kept) }
function start(p: Pace, now: number, go: Throw) {
  p.kept = null;
  if (go()) p.free = now + TUNING.punch.beat.gap;
}
