/* ───── Elemental counters: a single table ─────
   The order is the rule: each element beats the one right after it, the last beats the first. To reorder or add an element, edit only the RING table.
   ready: false = holds a place in the ring, not shown in the game yet. Because Earth holds its place, Lightning beats nothing yet and Water is beaten by nothing yet. */
export const RING = [
  { id: 'water', ready: true },
  { id: 'fire', ready: true },
  { id: 'wind', ready: true },
  { id: 'lightning', ready: true },
  { id: 'earth', ready: false },
] as const;

export type ElementId = (typeof RING)[number]['id'];

/** Multiplier for damage and posture */
export const POWER = { strong: 1.5, weak: 0.7, neutral: 1 } as const;

export type Relation = keyof typeof POWER;
export interface Matchup { relation: Relation; damage: number; posture: number }

/** The attacker's element against the defender's. If either has no element it is neutral. */
export function matchup<T extends string = ElementId>(
  attacker: T | undefined, defender: T | undefined,
  ring: readonly { readonly id: T }[] = RING as unknown as readonly { readonly id: T }[],
): Matchup {
  const a = ring.findIndex(e => e.id === attacker), d = ring.findIndex(e => e.id === defender), n = ring.length;
  const relation: Relation = a < 0 || d < 0 || a === d ? 'neutral' : (a + 1) % n === d ? 'strong' : (d + 1) % n === a ? 'weak' : 'neutral';
  return { relation, damage: POWER[relation], posture: POWER[relation] };
}
