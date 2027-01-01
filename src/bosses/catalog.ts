/* Every boss. id is its battle scene (addScene in the boss's file); load: its package, the file name must match the id */
import { packed } from '../engine/packs.ts';
export const BOSSES = {
  wooden: packed({ id: 'duel' }, () => import('./wooden/duel.ts')),
};
