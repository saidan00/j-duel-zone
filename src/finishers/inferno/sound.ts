/* ───── Sound of Infernal Arrow ─────
   Three pre-baked segments, each with left and right channels: charge (ignite and compress, running alongside the visuals from second 0, including the cutscene's panel rip, falling silent right before release), shot (release, the arrow streaks away), blast (explosion, then embers).
   Timings are read straight from IA so they match the visuals */
// @ts-nocheck
import {EARS,laterSounds} from '../../engine/audio.ts';
export {IA,IA_SND,iaPow} from './sound.bake.ts';
import {IA} from './sound.bake.ts';
Object.assign(IA,{ev:0,seed:1,hand:[],snd:[]}); // the part that changes during playback
EARS.inferno=k=>[k];
laterSounds('inferno',['charge','shot','blast'].map(k=>'inferno:'+k),10);
