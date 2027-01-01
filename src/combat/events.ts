/* ───── Sự kiện của trận đấu và hàng đợi có kiểu ─────
   Xử lý ngay trong khung hình: luật emit(), vòng lặp gọi flush(). Thứ tự người nghe cố định theo PRIORITY. */
import type { ElementId } from './elements.ts';

export type AttackType = 'fast' | 'heavy' | 'grab';
export type Effect = 'blunt' | 'slash' | 'pierce' | 'burn' | 'freeze' | 'shock' | 'crush';
export type Vec3 = readonly [number, number, number];
export type Side = -1 | 1;

export interface Mark { kind: 'slash' | 'blade' | 'burn' | 'coil' | 'hole'; r: number; ang?: number; seed?: number; power?: number; side?: number; dir?: Vec3 }

/** Đòn phát ra: chỉ mô tả cú đánh */
export interface Hit {
  move: string; by: 'player' | 'boss';
  type: AttackType; element?: ElementId;
  at: Vec3; dir: Vec3; power: number;
  effect: Effect;
  final?: boolean; // cú chốt của finisher
  side?: Side;     // tay nào ra đòn; không có thì là phép hoặc finisher
  speed?: number;  // tốc độ tay, quyết định mất bao nhiêu thế
  from?: Vec3;     // tia lửa nở ra từ đâu
  spot?: { ang: number; y: number }; // trúng chỗ nào trên thân: góc quanh thân, độ cao
  dent?: number;   // lõm sâu bao nhiêu
  push?: number;   // lực đẩy cố định; không có thì mục tiêu tự tính theo tốc độ tay và đà của mình
  mark?: Mark;     // dấu để lại trên thân, mục tiêu nào có thì mới in
  solo?: boolean;  // đòn tự lo tiếng, hình, máy quay; chỉ còn đẩy mục tiêu và đếm điểm
  tap?: boolean;   // một trong chuỗi cú giật liên tiếp: chỉ đẩy, không đếm điểm
  cmd?: any;       // đòn đang ra của hands.ts, cho phần hình và tiếng; luật không đọc
}
/** Luật đấu trả lời */
export interface HitResolved extends Hit {
  result: 'hit' | 'blocked' | 'parried' | 'dodged' | 'countered';
  damage: number;   // máu bên bị đánh mất
  posture: number;  // thanh thế của boss đổi bao nhiêu (âm: giảm)
  kill: boolean;
  perfect?: boolean; // parry chuẩn
}

/** late: chữ K.O muộn thêm bao nhiêu giây; mute: đòn tự lo tiếng nổ; pierce: mục tiêu còn nguyên, chỉ bị xuyên thủng */
export interface Finish { late?: number; mute?: boolean; pierce?: boolean }

/** Bậc hype: 1 đấm trúng · 2 parry · 3 parry chuẩn, phá thế · 4 đổi giai đoạn · 5 kết liễu */
export type HypeLevel = 1 | 2 | 3 | 4 | 5;

export interface Beat { index: number; move: string; type: AttackType; side: Side }

export interface CombatEvents {
  'hit-resolved': HitResolved;
  'finish': Finish;        // đòn kết đã xong phần đánh: mục tiêu vỡ, chữ K.O
  'hype': { level: HypeLevel };
  'beat-start': Beat;      // boss vào thế lấy đà
  'tell': Beat;            // chớp báo
  'swing': Beat;           // boss tung đòn
  'combo-end': { rest: number }; // hết chuỗi, boss hở sườn
  'tired': {};             // hết thể lực khi đỡ
  'posture-break': {};
  'phase-change': { phase: number };
  'roar': {};
  'finish-ready': {};
  'lose': {};
  'round-start': { round: number };
}

export type CombatEvent = { [K in keyof CombatEvents]: { type: K; data: CombatEvents[K] } }[keyof CombatEvents];

/** Số nhỏ chạy trước. body: mục tiêu nhận lực và dấu. Điểm đếm đầu tiên vì máy quay cần số combo; finish: cú chốt, sau khi mọi phần đã xong */
export const PRIORITY = { body: 5, score: 10, camera: 20, audio: 30, vfx: 40, target: 50, finish: 60 } as const;

export type Handler<T> = (data: T) => void;
export type OnError<M> = (error: unknown, type: keyof M, data: M[keyof M]) => void;

interface Sub { fn: Handler<any>; priority: number }

export class EventQueue<M extends object = CombatEvents> {
  private subs = new Map<keyof M, Sub[]>();
  private queue: { type: keyof M; data: M[keyof M] }[] = [];
  private flushing = false;
  private onError: OnError<M>;
  private limit: number;

  /** limit: số sự kiện tối đa trong một lần flush, quá thì coi là vòng lặp vô tận */
  constructor(onError: OnError<M>, limit = 1000) { this.onError = onError; this.limit = limit }

  /** Cùng priority thì theo thứ tự đăng ký. Trả về hàm huỷ đăng ký. */
  on<K extends keyof M>(type: K, fn: Handler<M[K]>, priority = 0): () => void {
    const sub: Sub = { fn, priority }, list = [...(this.subs.get(type) ?? []), sub].sort((a, b) => a.priority - b.priority);
    this.subs.set(type, list);
    return () => { this.subs.set(type, (this.subs.get(type) ?? []).filter(s => s !== sub)) };
  }

  emit<K extends keyof M>(type: K, data: M[K]): void { this.queue.push({ type, data }) }

  /** Sự kiện phát ra trong lúc flush được xử lý luôn, xếp sau các sự kiện đang chờ */
  flush(): void {
    if (this.flushing) return; // gọi lồng: vòng ngoài sẽ xử lý tiếp
    this.flushing = true;
    try {
      for (let i = 0; i < this.queue.length; i++) {
        const { type, data } = this.queue[i];
        if (i >= this.limit) {
          const recent = this.queue.slice(i - 6, i + 1).map(e => String(e.type)).join(' → ');
          throw new Error(`EventQueue: quá ${this.limit} sự kiện trong một lần flush, có vòng lặp? (${recent})`);
        }
        // mảng người nghe không bị sửa tại chỗ, nên đăng ký hay huỷ giữa chừng chỉ có tác dụng từ sự kiện sau
        for (const s of this.subs.get(type) ?? []) {
          try { s.fn(data) }
          catch (error) { try { this.onError(error, type, data) } catch { /* báo lỗi hỏng cũng không dừng */ } }
        }
      }
    } finally { this.queue.length = 0; this.flushing = false }
  }
}

/** Đưa các sự kiện luật trả về vào hàng đợi */
export function emitAll(q: EventQueue<CombatEvents>, events: readonly CombatEvent[]): void {
  for (const e of events) q.emit(e.type, e.data as never);
}
