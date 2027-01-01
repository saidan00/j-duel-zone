// Kiểu của trận đấu thử, phần hình. Chỉ có kiểu, nhập bằng import type
import type { DuelState, Status } from '../../combat/rules.ts';

/** Một hiệu ứng đang chạy trong duel.fx. k: 0 loé, 1 vành sóng, 2 loé chạm, 9 chùm tia lửa */
export interface DuFx {
  k: number; at: () => readonly number[]; t: number; life: number; c: number[];
  r?: number; a?: number;                              // k < 9
  n?: number; v?: number; s?: number; sd?: number;     // k = 9
}

/** duel.s là của luật; các trường của nó đọc thẳng qua duel được (state thay cho status), phần còn lại là của hình */
export type Duel = Readonly<Omit<DuelState, 'status'>> & {
  readonly state: Status; readonly progs: object[];
  id: string; on: boolean; s: DuelState; rate: number; raw: number; from: number[] | null;
  hot: number[]; core: number; white: number; crack: number; fist: number[]; glow: number[][]; slow: number; cz: number; czTo: number; cr: number; lines: number; fx: DuFx[];
};
