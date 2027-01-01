// Hàng đợi sự kiện chung của trận. Đòn phát qua onHit() trong game.ts; ai cần biết thì battle.on('hit-resolved', hàm, PRIORITY.…)
import { EventQueue } from '../combat/events.ts';
export const battle = new EventQueue((e, type) => console.error('sự kiện ' + String(type), e));
