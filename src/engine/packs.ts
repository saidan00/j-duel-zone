/* ───── Separately loaded packages ─────
   Each finisher, stance (except Boxing) and boss is a package, loaded only when needed. Before the package arrives, the list holds just a card: id, name, thumbnail, declared in catalog.ts of each folder.
   When the package arrives the module pours the rest into that same card (addFinisher, addStance), so whoever holds the card sees everything.
   Loading only waits for the packages of the selected stance and three finishers; the rest load gradually in the background (src/scenes/loop.ts). isReady() and hurry() in webgl.ts already account for this. */
interface Pack { load: () => Promise<unknown>; wait: Promise<boolean> | null; bad: number } // bad: how many times in a row loading has failed
export interface Packed { id: string; pack?: Pack | null } // pack is null once the package has arrived
const all: Packed[] = [], listeners: ((o: Packed) => void)[] = [];

/** Declare a card that has its own package */
export const packed = <T extends { id: string }>(card: T, load: () => Promise<unknown>): T & Packed => {
  const o = Object.assign(card, { pack: { load, wait: null, bad: 0 } });
  all.push(o);
  return o;
};
/** Pour everything of x into the card, keeping the card itself */
export const fill = <T extends object>(card: T, x: object): T => Object.defineProperties(card, Object.getOwnPropertyDescriptors(x));
/** Call fn each time a package arrives */
export const onPack = (fn: (o: Packed) => void) => { listeners.push(fn) };
export const packsLeft = () => all.some(o => o.pack);
/** Load a card's package. If already loading, share the wait; on failure return false and the next call retries */
export function fetchPack(o: Packed): Promise<boolean> {
  const p = o.pack;
  if (!p) return Promise.resolve(true);
  return p.wait ??= p.load().then(
    () => { o.pack = null; for (const fn of listeners) fn(o); return true },
    e => { console.error('could not load package ' + o.id, e); p.wait = null; p.bad++; return false });
}
/** Back online: treat as never having failed */
export const retryPacks = () => { for (const o of all) if (o.pack) o.pack.bad = 0 };
