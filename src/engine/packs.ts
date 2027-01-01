/* ───── Gói tải riêng ─────
   Mỗi finisher, thế đánh (trừ Boxing) và boss là một gói, chỉ tải khi cần. Trước khi gói về tới, trong danh sách chỉ có một thẻ: id, tên, hình nhỏ, khai ở catalog.ts của từng thư mục.
   Gói về thì mô-đun tự đổ phần còn lại vào đúng thẻ đó (addFinisher, addStance), nên ai đang giữ thẻ cũng thấy đủ.
   Lúc loading chỉ đợi gói của thế và ba finisher đang chọn; phần còn lại tải dần ở nền (src/scenes/loop.ts). isReady() và hurry() ở webgl.ts đã tính cả chuyện này. */
interface Pack { load: () => Promise<unknown>; wait: Promise<boolean> | null; bad: number } // bad: đã tải hỏng mấy lần liền
export interface Packed { id: string; pack?: Pack | null } // pack là null khi gói đã về
const all: Packed[] = [], listeners: ((o: Packed) => void)[] = [];

/** Khai một thẻ có gói riêng */
export const packed = <T extends { id: string }>(card: T, load: () => Promise<unknown>): T & Packed => {
  const o = Object.assign(card, { pack: { load, wait: null, bad: 0 } });
  all.push(o);
  return o;
};
/** Đổ mọi thứ của x vào thẻ, giữ nguyên thẻ */
export const fill = <T extends object>(card: T, x: object): T => Object.defineProperties(card, Object.getOwnPropertyDescriptors(x));
/** Gọi fn mỗi khi một gói vừa về */
export const onPack = (fn: (o: Packed) => void) => { listeners.push(fn) };
export const packsLeft = () => all.some(o => o.pack);
/** Tải gói của một thẻ. Đang tải thì đợi chung, hỏng thì trả về false và lần gọi sau thử lại */
export function fetchPack(o: Packed): Promise<boolean> {
  const p = o.pack;
  if (!p) return Promise.resolve(true);
  return p.wait ??= p.load().then(
    () => { o.pack = null; for (const fn of listeners) fn(o); return true },
    e => { console.error('không tải được gói ' + o.id, e); p.wait = null; p.bad++; return false });
}
/** Có mạng lại: coi như chưa hỏng lần nào */
export const retryPacks = () => { for (const o of all) if (o.pack) o.pack.bad = 0 };
