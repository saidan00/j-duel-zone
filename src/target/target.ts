/* ───── Mục tiêu: thứ đang đứng trước mặt, bao cát hoặc một boss ─────
   Mã chung (vòng lặp, vẽ, nút bấm, đòn) chỉ hỏi `target`, không hỏi đó là ai. Thêm một mục tiêu là viết một đối tượng theo giao diện này rồi setTarget(). */
import type { Hit, HitResolved } from '../combat/events.ts';

export interface Target {
  id: string;
  /** Chỗ để tập: trúng đòn thì đầy thanh nộ, tung finisher lúc nào cũng được, xem thử được trong Cài đặt */
  training: boolean;
  /** Luật: cú này trúng ra sao, mất bao nhiêu. Chỉ tính, chưa đổi gì */
  resolve(hit: Hit): HitResolved;
  /** Phản ứng riêng với cú vừa trúng. Lực đẩy chung đã do pushBag() lo */
  react?(e: HitResolved): void;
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
  /** Chưa tung được finisher thì trả về tên câu nhắc trong LANG */
  noFinisher?(): string | null;
}

export let target: Target;
export const setTarget = (t: Target) => { target = t };

/** Nền phòng tập: dark 0 là phòng sáng, 1 là sân đấu tối; blink loé sáng lên một nhịp */
export const stage = { dark: 0, blink: 0 };

type Step = (dt: number, raw: number) => void;
/** Việc mỗi khung hình của từng chế độ, chạy ngay trước khi đặt vị trí mục tiêu */
export const steps: Step[] = [];
