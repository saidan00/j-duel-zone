// The fight's shared event queue. Moves only call strike() and defeat(); whoever needs to know does battle.on('hit-resolved', fn, PRIORITY.…)
import { EventQueue, type Finish, type Hit } from '../combat/events.ts';
import { target } from '../target/target.ts';
export const battle = new EventQueue((e, type) => console.error('event ' + String(type), e));

/** Every hit by the player goes through here. The target answers how it takes the blow (resolve), then each part listens and does its job, within this same frame, in PRIORITY order */
export function strike(hit: Hit) { battle.emit('hit-resolved', target.resolve(hit)); if (hit.by === 'player' && (hit.final || hit.fatal)) battle.emit('last-blow', {}); battle.flush() }

/** Finisher done hitting: take down the target, K.O text, then the new one comes in */
export function defeat(f: Finish = {}) { battle.emit('last-blow', {}); battle.emit('finish', f); battle.flush() }
