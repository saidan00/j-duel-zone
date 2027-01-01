// Hàng đợi sự kiện chung của trận. Đòn chỉ gọi strike() và defeat(); ai cần biết thì battle.on('hit-resolved', hàm, PRIORITY.…)
import { EventQueue, type Finish, type Hit } from '../combat/events.ts';
import { target } from '../target/target.ts';
export const battle = new EventQueue((e, type) => console.error('sự kiện ' + String(type), e));

/** Mọi cú trúng của người chơi đi qua đây. Mục tiêu trả lời cú đó ra sao (resolve), rồi từng phần nghe và làm việc của mình, ngay trong khung hình này, thứ tự theo PRIORITY */
export function strike(hit: Hit) { battle.emit('hit-resolved', target.resolve(hit)); battle.flush() }

/** Finisher đánh xong: hạ mục tiêu, chữ K.O, rồi cái mới vào */
export function defeat(f: Finish = {}) { battle.emit('finish', f); battle.flush() }
