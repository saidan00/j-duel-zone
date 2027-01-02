/* ───── Boss 1, Woodclad ─────
   What it brings to a fight: body, poses, sounds. The fight itself is the same for every boss, see ../shared/duel/fight.ts */
import {FOES} from '../../combat/foes.ts';
import {tr} from '../../core/lang.ts';
import {add,m3tv,mix3,sub} from '../../core/math.ts';
import {bag} from '../../target/bag.ts';
import {FACE} from '../faces.ts';
import {duGuard,duel,fighter} from '../shared/duel/fight.ts';
import {DU_AT} from '../shared/duel/state.ts';
import {duPlay} from '../shared/duel/sound.ts';
import {DU_REST,DU_STAND,duDraw,duFist,duKick,duP,duPoseBag,duRig,duSet,duSpring} from './body.ts';
import {CLIPS} from './clips.ts';
import {victim} from './hurt/victim.ts';
import {dress,looks,shown,undress} from './looks.ts';
import {POSE,idle,slipped,stopped,swing,windUp} from './poses.ts';
import type {Attack} from './poses.ts';
const card=fighter({id:'duel',progs:[duP]},{
  foe:FOES.wooden,face:FACE.wooden,name:()=>tr('duName'),
  body:{rig:duRig,kick:duKick,set:duSet,spring:duSpring,fist:duFist,local:p=>m3tv(bag.M,sub(p,bag.pos)),
    fresh(){duRig.x=[...DU_REST];duRig.v.fill(0);duRig.pad.fill(0);duRig.padV.fill(0);duRig.w=11;duSet({})}},
  pose:{...POSE,stand:DU_STAND,idle,stopped,slipped,windUp:(k,s)=>windUp(k as Attack,s),swing:(k,s)=>swing(k as Attack,s)},
  heft:{jab:15,hook:12,slam:8.5,grab:13},big:['slam'],
  reach:{at:(k,s)=>[s*(k==='grab'?.30:DU_AT[0]!),DU_AT[1]!,DU_AT[2]!], // to where the player's hand is; a grab brings both hands, from the sides
    via:(k,s,A,T)=>k==='grab'?[s*1.55,.20,1.25]:k==='hook'?[s*1.25,.10,1.35]:k==='slam'?[s*.20,1.55,1.15]:add(mix3(A,T,.5),[s*.10,-.02,0])},
  wind(k,s){duPlay(k==='slam'?'heave':'creak',k==='slam'?.7:.35,s*.4)},whoosh:k=>k==='grab'?[1,.86]:[k==='slam'?1:.7,k==='slam'?.78:k==='hook'?.92:1.12],
  react:{blunt:{back:1,twist:1},slash:{back:.7,twist:1.5,chip:[.75,.62,.40]},burn:{back:1.1,twist:.7,chip:[1,.45,.10]},crush:{back:-.6,twist:.8}},
  hot:[[1,.36,.05],[1,.07,.04]],heat:()=>shown()?shown()>1?.72:0:null,dress,undress,clips:CLIPS,victim,
  target:{id:'wooden',foot:[0,-3.02,0],pose:duPoseBag,draw:duDraw,looks},
});
Object.defineProperty(duel,'progs',{get:()=>card.progs}); // the tests ask isReady(duel)
export {duGuard,duel,duRig};
