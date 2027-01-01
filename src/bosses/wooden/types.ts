// Types of the trial fight, visual part. Types only, import with import type
import type { DuelState, Status } from '../../combat/rules.ts';

/** An effect running in duel.fx. k: 0 flash, 1 shockwave ring, 2 contact flash, 9 spark burst */
export interface DuFx {
  k: number; at: () => readonly number[]; t: number; life: number; c: number[];
  r?: number; a?: number;                              // k < 9
  n?: number; v?: number; s?: number; sd?: number;     // k = 9
}

/** duel.s belongs to the rules; its fields can be read straight through duel (state in place of status), the rest belongs to the visuals */
export type Duel = Readonly<Omit<DuelState, 'status'>> & {
  readonly state: Status; readonly progs: object[];
  id: string; on: boolean; s: DuelState; rate: number; raw: number; from: number[] | null;
  hot: number[]; core: number; white: number; crack: number; fist: number[]; glow: number[][]; lean: number; leanTo: number; leanT: number; trail: number; tipT: number; gray: number; grayTo: number; grayK: number; slips: number; slow: number; cz: number; czTo: number; cr: number; lines: number; fx: DuFx[];
};
