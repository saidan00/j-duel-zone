/* ───── The stances taken into a duel ─────
   Pure: one or two stance ids, the first one is in hand when the fight starts. Saved as opts.bring, changed on the Skill and preparation screens (ui/loadout.ts).
   A card with `look` is only another look of that stance: both count as the same one, so they cannot be brought together */
export interface Bringable { id: string; look?: string }
type List = readonly Bringable[];

/** The stance behind a look */
export const stanceOf = (list: List, id: string): string => list.find(s => s.id === id)?.look ?? id;
/** All looks of a stance, its own id first. Just one when it has no other look */
export const looksOf = (list: List, id: string): string[] => list.filter(s => (s.look ?? s.id) === stanceOf(list, id)).map(s => s.id);
/** Stances the player may bring, looks left out */
export const owned = (list: List, locked: readonly string[]): string[] => list.filter(s => !s.look && !locked.includes(s.id)).map(s => s.id);

/** A save can hold anything, and a reward can move to another boss: keep what may be brought. Nothing chosen yet: the stance in hand, then the first other one the player owns */
export function readBring(raw: unknown, list: List, locked: readonly string[], hand?: string): string[] {
  const out: string[] = [];
  for (const id of Array.isArray(raw) ? raw as unknown[] : [hand, ...owned(list, locked)]) {
    if (typeof id !== 'string' || !list.some(s => s.id === id)) continue;
    const s = stanceOf(list, id);
    if (!locked.includes(s) && !out.some(o => stanceOf(list, o) === s)) out.push(id);
  }
  return out.length ? out.slice(0, 2) : [list[0]!.id];
}

/** Put a stance into a slot, counted from 0. Already in the other slot: the two trade places. '' empties the second slot, the first is never empty */
export function putStance(bring: readonly string[], slot: number, id: string, list: List): string[] {
  const s = stanceOf(list, id), same = (o?: string) => !!o && stanceOf(list, o) === s, other = bring[1 - slot];
  if (!id) return slot ? bring.slice(0, 1) : [...bring];
  if (same(other)) return bring[slot] ? [bring[1]!, bring[0]!] : [...bring];
  return slot ? [bring[0]!, id] : [id, ...bring.slice(1)];
}
