/* ───── Mục tiêu: thứ đang đứng trước mặt, bao cát hoặc một boss ─────
   Mã chung (vòng lặp, vẽ, nút bấm, đòn) chỉ hỏi `target`, không hỏi đó là ai. Thêm một mục tiêu là viết một đối tượng theo giao diện này rồi setTarget(). */
import type { Hit, HitResolved, Vec3 } from '../combat/events.ts';

/** Thân mục tiêu lúc này. Chỉ đọc, đòn nhắm theo đây; muốn dời thì strike() hoặc hold() */
export interface Body {
  readonly pos: number[];
  /** Hướng xoay 3×3, xếp theo cột. T: chưa tính xoắn, M: đã tính */
  readonly T: number[]; readonly M: number[];
  /** Đang xoắn quanh trục đứng bao nhiêu radian */
  readonly tw: number;
  /** Chỗ treo phía trên đầu */
  readonly anchor: number[];
  readonly flying: boolean;  // đang bị hất khỏi chỗ đứng
  readonly broken: boolean;  // vừa bị hạ, đang vỡ
  readonly moving: boolean;  // cái cũ đang rút đi hoặc cái mới đang rơi xuống
}
/** p: vị trí, R: hướng xoay (nhân sẵn độ thu nhỏ), far: thu nhỏ bao nhiêu vì ở xa, k: phóng to mảnh vỡ */
export interface Flight { p: number[]; R: number[]; far: number; k: number }

/** Quyền điều khiển thân mục tiêu mà finisher đang mượn. Trả rồi thì gọi gì cũng không có tác dụng */
export interface Hold {
  readonly by: string;
  /** Ghì lại: nhân mỗi khung hình. swing: đà đung đưa, angle: độ nghiêng, spin: đà xoắn, twist: độ xoắn */
  still(k: { swing?: number; angle?: number; spin?: number; twist?: number }): void;
  /** Lay nhẹ: cộng vào đà của đầu thân và chân thân theo [ngang, sâu] */
  sway(top: [number, number], foot: [number, number]): void;
  /** Kéo lên độ cao y và xoay tít với tốc độ spin */
  raise(y: number, spin: number): void;
  /** Gập thân quanh chỗ trúng; v là đà gập thay vì độ gập */
  bend(z: number | null, v?: number): void;
  /** Vuốt phẳng mọi vết lõm */
  smooth(): void;
  /** Hất khỏi chỗ đứng và đặt thẳng vào đây, gọi lại mỗi khung hình. flat: thân duỗi thẳng */
  fly(f: Flight, flat?: boolean): void;
  /** Ngay trước defeat(): mảnh vỡ to bao nhiêu */
  shards(k: number): void;
  /** Lỗ thủng (mark 'hole'): miệng lỗ sáng bao nhiêu, còn chảy bao nhiêu giây */
  wound(w: { glow?: number; leak?: number }): void;
  release(): void;
}

export interface Target {
  id: string;
  /** Chỗ để tập: trúng đòn thì đầy thanh nộ, tung finisher lúc nào cũng được, xem thử được trong Cài đặt */
  training: boolean;
  readonly body: Body;
  /** Điểm trên bề mặt thân: góc quanh thân (0 là phía người chơi), độ cao so với giữa thân */
  surface(ang: number, y: number): number[];
  /** Luật: cú này trúng ra sao, mất bao nhiêu. Chỉ tính, chưa đổi gì */
  resolve(hit: Hit): HitResolved;
  /** Thân nhận lực, vết lõm và dấu của mọi cú trúng, kể cả trong finisher */
  take(e: HitResolved): void;
  /** Phản ứng của nhân vật với cú vừa trúng, chọn theo nhãn effect. Không gọi trong lúc diễn finisher */
  react?(e: HitResolved): void;
  /** Cho finisher mượn thân. Đừng gọi thẳng, dùng hold() bên dưới */
  hold(by: string): Hold;
  /** Bị hạ: vỡ ra tại chỗ; rút xác cũ đi; đưa cái mới vào, tới nơi thì tự đặt game.busy=false */
  shatter(): void; leave(): void; renew(): void;
  /** Đặt vị trí khi không có finisher nào đang giữ */
  pose(): void;
  /** Vừa rơi xuống tới nơi, sẵn sàng */
  landed?(): void;
  /** F là finisher đang diễn, hoặc {} */
  draw(F: any): void;
  /** Xích, dây treo: vẽ bằng shader đồ vật o, trước hai tay */
  drawRig?(o: any, F: any, ball: (p: number[], r: number) => void): void;
  /** Lớp trong suốt, sau hai tay */
  drawFx?(F: any): void;
  camera?(): void;
  /** Nền nóng lên bao nhiêu, 0 tới 1 */
  heat(): number;
  /** Người chơi đang không đấm được (kiệt sức, gục, chờ kết liễu). Có thể xử lý luôn cú bấm đó, ví dụ bấm để đấu lại */
  stuck?(): boolean;
  guard?(on: boolean): void;
  /** Tay người chơi lúc đang đỡ (h.phase === 'guard') */
  guardPose?(h: any): void;
  /** Chưa tung được finisher thì trả về tên câu nhắc trong LANG */
  noFinisher?(): string | null;
}

export let target: Target;
export const setTarget = (t: Target) => { releaseHold(); target = t };
export const surface = (ang: number, y: number) => target.surface(ang, y);

let held: Hold | null = null;
/** Finisher mượn quyền đặt vị trí mục tiêu. endFinisher() tự trả; đòn khác hay màn khác giành lấy thì cũng tự trả */
export const hold = (by: string): Hold => { releaseHold(); return held = target.hold(by) };
export const releaseHold = () => { held?.release(); held = null };

/** Nền phòng tập: dark 0 là phòng sáng, 1 là sân đấu tối; blink loé sáng lên một nhịp */
export const stage = { dark: 0, blink: 0 };

type Step = (dt: number, raw: number) => void;
/** Việc mỗi khung hình của từng chế độ, chạy ngay trước khi đặt vị trí mục tiêu */
export const steps: Step[] = [];
