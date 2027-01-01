/* ───── Sounds of Orbital Energy Sphere ─────
   Four segments baked at idle time, each with left and right channels: charge (charging, runs alongside the picture from second 0), hit (touching the bag), fly (bag flying off), boom (distant explosion). The main sound of hit, fly and boom is on the very first sample and is triggered in the same frame as the event, so it stays in sync with the picture.
   The swirling wind spins with osTurn(), the sub-bass beats with OS.PULSE, the whistle fades with the bag's travel distance osRun() */
// @ts-nocheck
import {EARS,laterSounds} from '../../engine/audio.ts';
import {playTake} from '../shared/play.ts';
import {OS_SND} from './sound.bake.ts';
EARS.orb=k=>[k];
laterSounds('orbital',['charge','hit','fly','boom'].map(k=>'orb:'+k),10);
export const osPlay=(k,at=0)=>playTake(k,at,OS_SND,'orb:');
