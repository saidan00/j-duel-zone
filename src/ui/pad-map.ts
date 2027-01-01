/* ───── Controller buttons: names, and which action a press means ─────
   Pure functions, tested in pad-map.test.ts. Button numbers follow the "standard" mapping of the Gamepad API */
export type PadKind = 'xbox' | 'ps' | 'nintendo';
export type PadBinds = Record<string, number | null>;
const ARROWS = ['↑', '↓', '←', '→'];
const NAMES: Record<PadKind, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', ...ARROWS],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', ...ARROWS],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', ...ARROWS],
};
export const B = { ok: 0, back: 1, l1: 4, r1: 5, view: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 } as const;
/** The names printed on this controller, from the id string the browser gives */
export const padKind = (id: string): PadKind => /054c|playstation|dualshock|dualsense|sony/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|switch pro/i.test(id) ? 'nintendo' : 'xbox';
export const padName = (kind: PadKind, b: number | null | undefined): string => b == null ? '' : NAMES[kind][b] ?? String(b);
/** View, Menu and the D-pad always drive the menus, so they cannot be bound */
export const bindable = (b: number) => b < B.view || b === 10 || b === 11;

/** Finisher action → the move slot whose button plays it while burst is held */
export const BURST: Record<string, string> = { rage: 'straight', rage2: 'hook', rage3: 'upper' };
/** What pressing button b does. held: is this button down right now */
export function padAction(binds: PadBinds, b: number, held: (b: number) => boolean): string | null {
  const id = Object.keys(binds).find(k => binds[k] === b) ?? null;
  if (!id || id === 'burst') return null;
  if (binds.burst != null && held(binds.burst)) { const fin = Object.keys(BURST).find(k => BURST[k] === id); if (fin) return fin }
  return id;
}
/** What to print for an action, empty when nothing is bound */
export function padLabel(kind: PadKind, binds: PadBinds, id: string): string {
  const slot = BURST[id];
  if (!slot) return padName(kind, binds[id]);
  return binds.burst == null || binds[slot] == null ? '' : padName(kind, binds.burst) + '+' + padName(kind, binds[slot]);
}
/** Bind button b to id. Returns the action that held it before, which takes over the old button of id */
export function rebindPad(binds: PadBinds, id: string, b: number): string | null {
  const other = Object.keys(binds).find(k => k !== id && binds[k] === b) ?? null;
  if (other) binds[other] = binds[id] ?? null;
  binds[id] = b;
  return other;
}

export interface Box { x: number; y: number; w: number; h: number }
export type Dir = 'up' | 'down' | 'left' | 'right';
/** Which box the D-pad moves to from box `from`: the nearest one in that direction, sideways distance counts more. -1 when there is none */
export function nearest(boxes: Box[], from: number, dir: Dir): number {
  const a = boxes[from]; if (!a) return boxes.length ? 0 : -1;
  const s = dir === 'up' || dir === 'left' ? -1 : 1, tall = dir === 'up' || dir === 'down';
  let best = -1, score = Infinity;
  boxes.forEach((b, i) => {
    if (i === from) return;
    const ahead = tall ? (b.y + b.h / 2 - a.y - a.h / 2) * s : (b.x + b.w / 2 - a.x - a.w / 2) * s;
    const gap = tall ? (s > 0 ? b.y - a.y - a.h : a.y - b.y - b.h) : (s > 0 ? b.x - a.x - a.w : a.x - b.x - b.w); // free space between the two edges
    if (ahead <= 1 || gap < -Math.min(tall ? a.h : a.w, tall ? b.h : b.w) / 2) return;
    const off = tall ? Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w) : Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h); // 0 when they overlap sideways
    const mid = tall ? Math.abs(b.x + b.w / 2 - a.x - a.w / 2) : Math.abs(b.y + b.h / 2 - a.y - a.h / 2);
    const k = Math.max(0, gap) + off * 3 + mid * .15;
    if (!tall && off > 0) return; // left and right stay on the row
    if (k < score) { score = k; best = i }
  });
  return best;
}
