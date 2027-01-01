/* ───── Khắc chế hệ: một bảng duy nhất ─────
   Thứ tự chính là luật: mỗi hệ thắng hệ đứng ngay sau, hệ cuối thắng hệ đầu. Đổi thứ tự hay thêm hệ chỉ sửa bảng RING.
   ready: false = giữ sẵn chỗ trong vòng, chưa hiện trong game. Nhờ Thổ giữ chỗ nên Lôi chưa khắc ai và Thuỷ chưa bị ai khắc. */
export const RING = [
  { id: 'water', ready: true },
  { id: 'fire', ready: true },
  { id: 'wind', ready: true },
  { id: 'lightning', ready: true },
  { id: 'earth', ready: false },
] as const;

export type ElementId = (typeof RING)[number]['id'];

/** Hệ số nhân sát thương và thanh thế */
export const POWER = { strong: 1.5, weak: 0.7, neutral: 1 } as const;

export type Relation = keyof typeof POWER;
export interface Matchup { relation: Relation; damage: number; posture: number }

/** Hệ của người đánh so với hệ của bên đỡ đòn. Thiếu một trong hai hệ thì trung tính. */
export function matchup<T extends string = ElementId>(
  attacker: T | undefined, defender: T | undefined,
  ring: readonly { readonly id: T }[] = RING as unknown as readonly { readonly id: T }[],
): Matchup {
  const a = ring.findIndex(e => e.id === attacker), d = ring.findIndex(e => e.id === defender), n = ring.length;
  const relation: Relation = a < 0 || d < 0 || a === d ? 'neutral' : (a + 1) % n === d ? 'strong' : (d + 1) % n === a ? 'weak' : 'neutral';
  return { relation, damage: POWER[relation], posture: POWER[relation] };
}
