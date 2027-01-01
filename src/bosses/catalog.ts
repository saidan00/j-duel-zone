/* Mọi boss. id là màn đấu của nó (addScene trong tệp của boss), load: gói của nó, tên tệp phải trùng với id */
import { packed } from '../engine/packs.ts';
export const BOSSES = {
  wooden: packed({ id: 'duel' }, () => import('./wooden/duel.ts')),
};
